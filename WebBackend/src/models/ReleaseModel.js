import pool from '../config/db.js';
import fs from 'fs';
import path from 'path';

class ReleaseModel {
  static async initTable() {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS connector_releases (
          id SERIAL PRIMARY KEY,
          version VARCHAR(50) NOT NULL UNIQUE,
          release_notes TEXT,
          file_path TEXT NOT NULL,
          file_size BIGINT DEFAULT 0,
          is_latest BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Check if any release exists
      const { rows } = await pool.query('SELECT COUNT(*)::int as count FROM connector_releases');
      if (rows[0].count === 0) {
        // Seed default v1.0.0 release using existing CloudStorageConnector.exe
        const releasesDir = path.resolve('uploads/releases');
        if (!fs.existsSync(releasesDir)) {
          fs.mkdirSync(releasesDir, { recursive: true });
        }
        const defaultExeSrc = path.resolve('../CloudStorageConnector/CloudStorageConnector.exe');
        const defaultExeDst = path.join(releasesDir, 'CloudStorageConnector_v1.0.0.exe');
        
        let fileSize = 0;
        if (fs.existsSync(defaultExeSrc)) {
          fs.copyFileSync(defaultExeSrc, defaultExeDst);
          fileSize = fs.statSync(defaultExeDst).size;
        } else {
          // Fallback dummy executable file if build binary is not found
          fs.writeFileSync(defaultExeDst, 'MSPK Cloud Storage Connector v1.0.0 Executable');
          fileSize = fs.statSync(defaultExeDst).size;
        }

        await pool.query(
          `INSERT INTO connector_releases (version, release_notes, file_path, file_size, is_latest)
           VALUES ($1, $2, $3, $4, true)`,
          ['1.0.0', 'Initial Release of MSPK Cloud Storage Connector for Windows.', defaultExeDst, fileSize]
        );
        console.log('[ReleaseModel] Initialized connector_releases table and seeded v1.0.0 release.');
      }
    } catch (err) {
      console.error('[ReleaseModel] Init error:', err);
    }
  }

  static async getLatest() {
    await this.initTable();
    const { rows } = await pool.query('SELECT * FROM connector_releases WHERE is_latest = true ORDER BY id DESC LIMIT 1');
    return rows[0] || null;
  }

  static async getAll() {
    await this.initTable();
    const { rows } = await pool.query('SELECT * FROM connector_releases ORDER BY id DESC');
    return rows;
  }

  static async getByVersion(version) {
    await this.initTable();
    const { rows } = await pool.query('SELECT * FROM connector_releases WHERE version = $1', [version]);
    return rows[0] || null;
  }

  static async createRelease({ version, releaseNotes, filePath, fileSize }) {
    await this.initTable();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE connector_releases SET is_latest = false');
      const { rows } = await client.query(
        `INSERT INTO connector_releases (version, release_notes, file_path, file_size, is_latest)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (version) DO UPDATE SET
           release_notes = EXCLUDED.release_notes,
           file_path = EXCLUDED.file_path,
           file_size = EXCLUDED.file_size,
           is_latest = true,
           created_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [version, releaseNotes, filePath, fileSize]
      );
      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

export default ReleaseModel;

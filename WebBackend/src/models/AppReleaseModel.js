import pool from '../config/db.js';

class AppReleaseModel {
  static async initTable() {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS app_releases (
          id SERIAL PRIMARY KEY,
          platform VARCHAR(50) NOT NULL DEFAULT 'android',
          version VARCHAR(50) NOT NULL,
          version_code INTEGER DEFAULT 1,
          update_type VARCHAR(20) NOT NULL DEFAULT 'FLEXIBLE', -- 'FLEXIBLE' | 'MANDATORY'
          min_version VARCHAR(50) DEFAULT '1.0.0',
          release_notes TEXT,
          download_url TEXT,
          file_path TEXT,
          file_size BIGINT DEFAULT 0,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_app_releases_platform_active 
          ON app_releases(platform, is_active);
      `);

      // Seed initial Android release if table is empty
      const { rows } = await pool.query(
        "SELECT COUNT(*)::int as count FROM app_releases WHERE platform = 'android'"
      );
      if (rows[0].count === 0) {
        await pool.query(`
          INSERT INTO app_releases 
            (platform, version, version_code, update_type, min_version, release_notes, download_url, is_active)
          VALUES 
            ('android', '1.0.0', 1, 'FLEXIBLE', '1.0.0', 'Initial release of MyStor Android App featuring workspace file browsing, multi-level copy/move, in-app downloads, and connector node synchronization.', '/releases', true)
        `);
      }
    } catch (err) {
      console.error('[AppReleaseModel] initTable error:', err);
    }
  }

  static async getLatest(platform = 'android') {
    await this.initTable();
    const { rows } = await pool.query(
      `SELECT * FROM app_releases 
       WHERE LOWER(platform) = $1 AND is_active = true 
       ORDER BY id DESC LIMIT 1`,
      [platform.toLowerCase().trim()]
    );
    return rows[0] || null;
  }

  static async getAll(platform = 'android') {
    await this.initTable();
    const { rows } = await pool.query(
      `SELECT * FROM app_releases 
       WHERE LOWER(platform) = $1 
       ORDER BY id DESC`,
      [platform.toLowerCase().trim()]
    );
    return rows;
  }

  static async publishRelease({
    platform = 'android',
    version,
    versionCode = 1,
    updateType = 'FLEXIBLE',
    minVersion = '1.0.0',
    releaseNotes = '',
    downloadUrl = '',
    filePath = null,
    fileSize = 0,
  }) {
    await this.initTable();
    const cleanPlatform = (platform || 'android').toLowerCase().trim();
    const cleanUpdateType = updateType === 'MANDATORY' ? 'MANDATORY' : 'FLEXIBLE';

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Set existing releases of this platform as not active
      await client.query(
        `UPDATE app_releases 
         SET is_active = false 
         WHERE LOWER(platform) = $1`,
        [cleanPlatform]
      );

      const { rows } = await client.query(
        `INSERT INTO app_releases 
           (platform, version, version_code, update_type, min_version, release_notes, download_url, file_path, file_size, is_active, created_at, updated_at)
         VALUES 
           ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING *`,
        [
          cleanPlatform,
          version.trim(),
          parseInt(versionCode, 10) || 1,
          cleanUpdateType,
          (minVersion || '1.0.0').trim(),
          releaseNotes || '',
          downloadUrl || '',
          filePath,
          fileSize,
        ]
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

export default AppReleaseModel;


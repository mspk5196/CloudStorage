import pool from '../config/db.js';

class AppReleaseModel {
  static async getLatest(platform = 'android') {
    const { rows } = await pool.query(
      `SELECT * FROM app_releases 
       WHERE LOWER(platform) = $1 AND is_active = true 
       ORDER BY id DESC LIMIT 1`,
      [platform.toLowerCase().trim()]
    );
    return rows[0] || null;
  }

  static async getAll(platform = 'android') {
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


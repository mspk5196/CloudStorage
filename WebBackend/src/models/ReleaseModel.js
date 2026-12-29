import pool from '../config/db.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

class ReleaseModel {
  static getDefaultPackageType(osType = 'windows') {
    return (osType || 'windows').toLowerCase().trim() === 'linux' ? 'appimage' : 'msix';
  }

  static getDefaultExtension(osType = 'windows', packageType = '') {
    const cleanOs = (osType || 'windows').toLowerCase().trim();
    const cleanPkg = (packageType || '').toLowerCase().trim();
    if (cleanOs === 'linux') {
      if (cleanPkg === 'deb') return '.deb';
      if (cleanPkg === 'rpm') return '.rpm';
      if (cleanPkg === 'tar.gz' || cleanPkg === 'targz') return '.tar.gz';
      return '.AppImage';
    }
    if (cleanPkg === 'msixbundle') return '.msixbundle';
    if (cleanPkg === 'exe') return '.exe';
    return '.msix';
  }

  static computeChecksum(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        const fileBuffer = fs.readFileSync(filePath);
        return crypto.createHash('sha256').update(fileBuffer).digest('hex');
      }
    } catch (e) {
      console.warn('[ReleaseModel] Could not compute SHA256 checksum:', e.message);
    }
    return null;
  }

  static get META_COLS() {
    return 'id, version, release_notes, file_path, file_size, is_latest, created_at, os_type, package_type, architecture, checksum_sha256, min_supported_version, channel, download_url, install_instructions';
  }

  static async getBinaryById(id) {
    const { rows } = await pool.query('SELECT file_data FROM connector_releases WHERE id = $1 LIMIT 1', [id]);
    return rows[0]?.file_data || null;
  }

  static async getLatest(osType = null, packageType = null) {
    let query = `SELECT ${this.META_COLS} FROM connector_releases WHERE is_latest = true`;
    const params = [];

    if (osType) {
      params.push(osType.toLowerCase());
      query += ` AND LOWER(os_type) = $${params.length}`;
    }
    if (packageType) {
      params.push(packageType.toLowerCase());
      query += ` AND LOWER(package_type) = $${params.length}`;
    }

    query += ' ORDER BY id DESC LIMIT 1';
    const { rows } = await pool.query(query, params);
    if (rows[0]) return rows[0];

    // Fallback without packageType if specific package type wasn't found
    if (osType && packageType) {
      const fallback = await pool.query(
        `SELECT ${this.META_COLS} FROM connector_releases WHERE is_latest = true AND LOWER(os_type) = $1 ORDER BY id DESC LIMIT 1`,
        [osType.toLowerCase()]
      );
      if (fallback.rows[0]) return fallback.rows[0];
    }

    // Global fallback
    const { rows: fallbackRows } = await pool.query(`SELECT ${this.META_COLS} FROM connector_releases WHERE is_latest = true ORDER BY id DESC LIMIT 1`);
    return fallbackRows[0] || null;
  }

  static async getAll(osType = null) {
    if (osType) {
      const { rows } = await pool.query(
        `SELECT ${this.META_COLS} FROM connector_releases WHERE LOWER(os_type) = $1 ORDER BY id DESC`,
        [osType.toLowerCase()]
      );
      return rows;
    }
    const { rows } = await pool.query(`SELECT ${this.META_COLS} FROM connector_releases ORDER BY id DESC`);
    return rows;
  }

  static async getByVersion(version, osType = null, packageType = null) {
    let query = `SELECT ${this.META_COLS} FROM connector_releases WHERE version = $1`;
    const params = [version];

    if (osType) {
      params.push(osType.toLowerCase());
      query += ` AND LOWER(os_type) = $${params.length}`;
    }
    if (packageType) {
      params.push(packageType.toLowerCase());
      query += ` AND LOWER(package_type) = $${params.length}`;
    }

    query += ' ORDER BY id DESC LIMIT 1';
    const { rows } = await pool.query(query, params);
    return rows[0] || null;
  }

  static async createRelease({
    version,
    releaseNotes,
    filePath,
    fileSize,
    osType = 'windows',
    packageType,
    architecture = 'amd64',
    checksumSha256 = null,
    minSupportedVersion = null,
    channel = 'stable',
    downloadUrl = null,
    installInstructions = null,
  }) {
    const cleanOs = (osType || 'windows').toLowerCase().trim();
    const cleanPkg = (packageType || this.getDefaultPackageType(cleanOs)).toLowerCase().trim();
    const cleanArch = (architecture || 'amd64').toLowerCase().trim();
    const checksum = checksumSha256 || this.computeChecksum(filePath);
    const resolvedUrl = downloadUrl || `/api/connector/download/latest?os=${cleanOs}&pkg=${cleanPkg}`;
    let fileData = null;
    try {
      if (filePath && fs.existsSync(filePath)) {
        fileData = fs.readFileSync(filePath);
      }
    } catch (_) {}

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Mark previous releases of the same os and package type as not latest
      await client.query(
        `UPDATE connector_releases 
         SET is_latest = false 
         WHERE LOWER(os_type) = $1 AND LOWER(package_type) = $2`,
        [cleanOs, cleanPkg]
      );

      const { rows } = await client.query(
        `INSERT INTO connector_releases 
         (version, release_notes, file_path, file_size, is_latest, os_type, package_type, architecture, checksum_sha256, min_supported_version, channel, download_url, install_instructions, file_data, created_at)
         VALUES ($1, $2, $3, $4, true, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_TIMESTAMP)
         ON CONFLICT (version, os_type, package_type, architecture) DO UPDATE SET
           release_notes = EXCLUDED.release_notes,
           file_path = EXCLUDED.file_path,
           file_size = EXCLUDED.file_size,
           is_latest = true,
           checksum_sha256 = EXCLUDED.checksum_sha256,
           min_supported_version = EXCLUDED.min_supported_version,
           channel = EXCLUDED.channel,
           download_url = EXCLUDED.download_url,
           install_instructions = EXCLUDED.install_instructions,
           file_data = COALESCE(EXCLUDED.file_data, connector_releases.file_data),
           created_at = CURRENT_TIMESTAMP
         RETURNING ${this.META_COLS}`,
        [
          version.trim(),
          releaseNotes || '',
          filePath,
          fileSize,
          cleanOs,
          cleanPkg,
          cleanArch,
          checksum,
          minSupportedVersion,
          channel,
          resolvedUrl,
          installInstructions,
          fileData,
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

export default ReleaseModel;

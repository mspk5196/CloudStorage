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

  static async initTable() {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS connector_releases (
          id SERIAL PRIMARY KEY,
          version VARCHAR(50) NOT NULL,
          release_notes TEXT,
          file_path TEXT NOT NULL,
          file_size BIGINT DEFAULT 0,
          is_latest BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          os_type VARCHAR(50) DEFAULT 'windows',
          package_type VARCHAR(50) DEFAULT 'msix',
          architecture VARCHAR(50) DEFAULT 'amd64',
          checksum_sha256 VARCHAR(64),
          min_supported_version VARCHAR(50),
          channel VARCHAR(50) DEFAULT 'stable',
          download_url TEXT,
          install_instructions TEXT
        );

        ALTER TABLE connector_releases DROP CONSTRAINT IF EXISTS connector_releases_version_key;

        ALTER TABLE connector_releases
          ADD COLUMN IF NOT EXISTS os_type VARCHAR(50) DEFAULT 'windows',
          ADD COLUMN IF NOT EXISTS package_type VARCHAR(50) DEFAULT 'msix',
          ADD COLUMN IF NOT EXISTS architecture VARCHAR(50) DEFAULT 'amd64',
          ADD COLUMN IF NOT EXISTS checksum_sha256 VARCHAR(64),
          ADD COLUMN IF NOT EXISTS min_supported_version VARCHAR(50),
          ADD COLUMN IF NOT EXISTS channel VARCHAR(50) DEFAULT 'stable',
          ADD COLUMN IF NOT EXISTS download_url TEXT,
          ADD COLUMN IF NOT EXISTS install_instructions TEXT,
          ADD COLUMN IF NOT EXISTS file_data BYTEA;

        CREATE UNIQUE INDEX IF NOT EXISTS idx_connector_releases_ver_os_pkg 
          ON connector_releases(version, os_type, package_type, architecture);

        CREATE INDEX IF NOT EXISTS idx_connector_releases_latest_os 
          ON connector_releases(os_type, is_latest);
      `);

      // Check if windows release exists
      const { rows: winRows } = await pool.query("SELECT COUNT(*)::int as count FROM connector_releases WHERE LOWER(os_type) = 'windows'");
      const releasesDir = path.resolve('uploads/releases');
      if (!fs.existsSync(releasesDir)) {
        fs.mkdirSync(releasesDir, { recursive: true });
      }

      if (winRows[0].count === 0) {
        const defaultExeSrc = path.resolve('../CloudStorageConnector/CloudStorageConnector.exe');
        const defaultExeDst = path.join(releasesDir, 'CloudStorageConnector_v1.0.0.exe');
        let winFileSize = 0;
        if (fs.existsSync(defaultExeSrc)) {
          fs.copyFileSync(defaultExeSrc, defaultExeDst);
          winFileSize = fs.statSync(defaultExeDst).size;
        } else {
          fs.writeFileSync(defaultExeDst, 'MyStor Connector v1.0.0 Windows Executable');
          winFileSize = fs.statSync(defaultExeDst).size;
        }
        const winChecksum = this.computeChecksum(defaultExeDst);

        await pool.query(
          `INSERT INTO connector_releases 
           (version, release_notes, file_path, file_size, is_latest, os_type, package_type, architecture, checksum_sha256, download_url)
           VALUES ($1, $2, $3, $4, true, 'windows', 'exe', 'amd64', $5, '/api/connector/download/latest?os=windows')
           ON CONFLICT DO NOTHING`,
          ['1.0.0', 'Initial Release of MyStor Connector for Windows.', defaultExeDst, winFileSize, winChecksum]
        );
      }

      // Check if linux release exists
      const { rows: linuxRows } = await pool.query("SELECT COUNT(*)::int as count FROM connector_releases WHERE LOWER(os_type) = 'linux'");
      if (linuxRows[0].count === 0) {
        const defaultAppImageDst = path.join(releasesDir, 'MyStorConnector_v1.0.0.AppImage');
        if (!fs.existsSync(defaultAppImageDst)) {
          fs.writeFileSync(defaultAppImageDst, '#!/bin/sh\necho "MyStor Connector v1.0.0 for Linux"\n');
        }
        const linuxFileSize = fs.statSync(defaultAppImageDst).size;
        const linuxChecksum = this.computeChecksum(defaultAppImageDst);

        await pool.query(
          `INSERT INTO connector_releases 
           (version, release_notes, file_path, file_size, is_latest, os_type, package_type, architecture, checksum_sha256, download_url, install_instructions)
           VALUES ($1, $2, $3, $4, true, 'linux', 'appimage', 'amd64', $5, '/api/connector/download/latest?os=linux&pkg=appimage', 'chmod +x MyStorConnector.AppImage && ./MyStorConnector.AppImage')
           ON CONFLICT DO NOTHING`,
          ['1.0.0', 'Universal AppImage release for Ubuntu, Debian, Fedora, Arch, RHEL, CentOS, openSUSE.', defaultAppImageDst, linuxFileSize, linuxChecksum]
        );
      }
    } catch (err) {
      console.error('[ReleaseModel] Init error:', err);
    }
  }

  static get META_COLS() {
    return 'id, version, release_notes, file_path, file_size, is_latest, created_at, os_type, package_type, architecture, checksum_sha256, min_supported_version, channel, download_url, install_instructions';
  }

  static async getBinaryById(id) {
    await this.initTable();
    const { rows } = await pool.query('SELECT file_data FROM connector_releases WHERE id = $1 LIMIT 1', [id]);
    return rows[0]?.file_data || null;
  }

  static async getLatest(osType = null, packageType = null) {
    await this.initTable();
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
    await this.initTable();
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
    await this.initTable();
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
    await this.initTable();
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

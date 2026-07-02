import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const FileModel = {
  /**
   * Upsert a batch of file records sent by the Connector after a scan.
   * Uses file_hash + relative_path + device_id as the natural key.
   *
   * @param {number} workspaceId
   * @param {number} deviceId
   * @param {Array<{
   *   fileName: string,
   *   fileExtension: string,
   *   mimeType: string,
   *   fileSize: number,
   *   fileHash: string,
   *   relativePath: string,
   *   folderId?: number,
   *   lastModifiedAt?: string,
   *   createdByAuthUserId: string
   * }>} files
   */
  async upsertBatch(workspaceId, deviceId, files) {
    if (!files || files.length === 0) return { inserted: 0, updated: 0 };

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      let inserted = 0;
      let updated  = 0;

      for (const f of files) {
        // Check if this file already exists (by relative_path + device)
        const [existing] = await conn.query(`
          SELECT id FROM files
          WHERE device_id = ? AND relative_path = ? AND status != 'DELETED'
          LIMIT 1
        `, [deviceId, f.relativePath]);

        if (existing.length > 0) {
          // Update metadata
          await conn.query(`
            UPDATE files
            SET file_name = ?, file_extension = ?, mime_type = ?,
                file_size = ?, file_hash = ?, last_modified_at = ?,
                status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `, [
            f.fileName, f.fileExtension || null, f.mimeType || null,
            f.fileSize || 0, f.fileHash || null,
            f.lastModifiedAt || null,
            existing[0].id,
          ]);
          updated++;
        } else {
          // Insert new file record
          await conn.query(`
            INSERT INTO files 
              (workspace_id, folder_id, device_id, file_name, file_extension,
               mime_type, file_size, file_hash, relative_path, last_modified_at,
               created_by_auth_user_id, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')
          `, [
            workspaceId,
            f.folderId || null,
            deviceId,
            f.fileName,
            f.fileExtension || null,
            f.mimeType || null,
            f.fileSize || 0,
            f.fileHash || null,
            f.relativePath,
            f.lastModifiedAt || null,
            f.createdByAuthUserId,
          ]);
          inserted++;
        }
      }

      await conn.commit();
      return { inserted, updated };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /**
   * Mark files as DELETED if they no longer exist on the device.
   * Called after a full scan — pass all currently existing relativePaths.
   *
   * @param {number} deviceId
   * @param {string[]} existingPaths - relative paths that still exist on disk
   */
  async markMissingAsDeleted(deviceId, existingPaths) {
    if (existingPaths.length === 0) {
      // If no files reported, mark everything from this device as deleted
      await pool.query(`
        UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
        WHERE device_id = ? AND status = 'ACTIVE'
      `, [deviceId]);
      return;
    }

    // Mark files NOT in the current list as deleted
    const placeholders = existingPaths.map(() => '?').join(', ');
    await pool.query(`
      UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
      WHERE device_id = ? AND status = 'ACTIVE'
        AND relative_path NOT IN (${placeholders})
    `, [deviceId, ...existingPaths]);
  },

  /**
   * Get files for a workspace, optionally filtered by folder.
   *
   * @param {number} workspaceId
   * @param {object} opts
   * @param {number|null} opts.folderId - if null, returns root-level files
   * @param {boolean} opts.allFolders  - if true, ignores folder filter
   * @param {number} opts.limit
   * @param {number} opts.offset
   */
  async getByWorkspace(workspaceId, { folderId = null, allFolders = false, limit = 100, offset = 0 } = {}) {
    let query = `
      SELECT f.*, d.device_name
      FROM files f
      JOIN devices d ON d.id = f.device_id
      WHERE f.workspace_id = ? AND f.status = 'ACTIVE'
    `;
    const params = [workspaceId];

    if (!allFolders) {
      query += folderId ? ' AND f.folder_id = ?' : ' AND f.folder_id IS NULL';
      if (folderId) params.push(folderId);
    }

    query += ' ORDER BY f.file_name ASC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows] = await pool.query(query, params);
    return rows;
  },

  /** Get a single file by ID */
  async getById(fileId, workspaceId) {
    const [[file]] = await pool.query(`
      SELECT f.*, d.device_name, d.status as device_status,
             ds.storage_path
      FROM files f
      JOIN devices d ON d.id = f.device_id
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE f.id = ? AND f.workspace_id = ? AND f.status = 'ACTIVE'
    `, [fileId, workspaceId]);
    return file || null;
  },
};

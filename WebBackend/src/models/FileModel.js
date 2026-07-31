import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';
import { FolderModel } from './FolderModel.js';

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

    const conn = await pool.connect();
    try {
      await conn.query(`ALTER TABLE folders ALTER COLUMN created_by_auth_user_id DROP NOT NULL`).catch(() => {});

      // Clean up any previously erroneously indexed obfuscated .dat file entries from DB
      await conn.query(
        `UPDATE files SET status = 'DELETED' WHERE workspace_id = $1 AND (file_name LIKE 'enc_%.dat' OR relative_path LIKE 'enc_%.dat')`,
        [workspaceId]
      ).catch(() => {});

      // Resolve default created_by auth user ID (workspace owner) for folder auto-creations
      let defaultCreatedBy = null;
      const { rows: wsRows } = await conn.query(
        `SELECT owner_auth_user_id FROM workspaces WHERE id = $1`,
        [workspaceId]
      );
      if (wsRows.length > 0 && wsRows[0].owner_auth_user_id) {
        defaultCreatedBy = wsRows[0].owner_auth_user_id;
      }

      let inserted = 0;
      let updated  = 0;

      for (const f of files) {
        // Resolve folderId from relativePath
        let folderId = f.folderId || null;
        if (!folderId && f.relativePath && f.relativePath.includes('/')) {
          const parts = f.relativePath.split('/');
          parts.pop(); // remove file name
          
          let currentParent = null;
          for (const folderName of parts) {
            // Find folder by name and parent
            let query = `SELECT id FROM folders WHERE workspace_id = $1 AND name = $2`;
            let params = [workspaceId, folderName];
            if (currentParent) {
              query += ` AND parent_folder_id = $3`;
              params.push(currentParent);
            } else {
              query += ` AND parent_folder_id IS NULL`;
            }
            const { rows: rows } = await conn.query(query, params);
            if (rows.length > 0) {
              currentParent = rows[0].id;
            } else {
              // Folder doesn't exist, create it
              const createdBy = f.createdByAuthUserId || defaultCreatedBy;
              const insertQuery = `
                INSERT INTO folders (workspace_id, device_id, parent_folder_id, name, created_by_auth_user_id)
                VALUES ($1, $2, $3, $4, $5) RETURNING id
              `;
              const insertParams = [workspaceId, deviceId, currentParent || null, folderName, createdBy];
              const { rows: newFolder } = await conn.query(insertQuery, insertParams);
              currentParent = newFolder[0].id;
            }
          }
          if (currentParent) {
            folderId = currentParent;
          }
        }

        // Check if this file already exists (by relative_path + device)
        const { rows: existing } = await conn.query(`
          SELECT id FROM files
          WHERE device_id = $1 AND relative_path = $2 AND status != 'DELETED'
          LIMIT 1
        `, [deviceId, f.relativePath]);

        if (existing.length > 0) {
          // Update metadata — but only update folder_id if we successfully resolved it;
          // otherwise keep the existing folder_id to avoid losing correct folder assignment.
          const updateFolderClause = folderId !== null ? ', folder_id = $7' : '';
          const updateParams = [
            f.fileName, f.fileExtension || null, f.mimeType || null,
            f.fileSize || 0, f.fileHash || null,
            f.lastModifiedAt || null,
          ];
          if (folderId !== null) updateParams.push(folderId);
          updateParams.push(existing[0].id);

          await conn.query(`
            UPDATE files
            SET file_name = $1, file_extension = $2, mime_type = $3,
                file_size = $4, file_hash = $5, last_modified_at = $6${updateFolderClause},
                status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP
            WHERE id = $${updateParams.length}
          `, updateParams);
          updated++;
        } else {
          // Insert new file record
          await conn.query(`
            INSERT INTO files 
              (workspace_id, folder_id, device_id, file_name, file_extension,
               mime_type, file_size, file_hash, relative_path, last_modified_at,
               created_by_auth_user_id, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'ACTIVE') RETURNING id
          `, [
            workspaceId,
            folderId,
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

      await conn.query('COMMIT');
      return { inserted, updated };
    } catch (err) {
      await conn.query('ROLLBACK');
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
        WHERE device_id = $1 AND status = 'ACTIVE'
      `, [deviceId]);
      return;
    }

    // Mark files NOT in the current list as deleted
    const placeholders = existingPaths.map((_, i) => `$${i + 2}`).join(', ');
    await pool.query(`
      UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
      WHERE device_id = $1 AND status = 'ACTIVE'
        AND relative_path NOT IN (${placeholders})
    `, [deviceId, ...existingPaths]);
  },

  /**
   * Mark a specific file as DELETED.
   * @param {string|number} fileId
   * @param {string|number} workspaceId
   */
  async deleteById(fileId, workspaceId) {
    await pool.query(`
      UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND workspace_id = $2
    `, [fileId, workspaceId]);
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
      WHERE f.workspace_id = $1 AND f.status = 'ACTIVE'
    `;
    const params = [workspaceId];

    if (!allFolders) {
      query += folderId ? ' AND f.folder_id = $2' : ' AND f.folder_id IS NULL';
      if (folderId) params.push(folderId);
    }

    query += ` ORDER BY f.file_name ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const { rows: rows } = await pool.query(query, params);
    return rows;
  },

  /** Get a single file by ID */
  async getById(fileId, workspaceId) {
    const { rows: [file] } = await pool.query(`
      SELECT f.*, d.device_name, d.status as device_status,
             ds.storage_path
      FROM files f
      JOIN devices d ON d.id = f.device_id
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE f.id = $1 AND f.workspace_id = $2 AND f.status = 'ACTIVE'
    `, [fileId, workspaceId]);
    return file || null;
  },

  /** Get files explicitly shared with a user */
  async getSharedFiles(authUserId) {
    const { rows: rows } = await pool.query(`
      SELECT f.*, w.name as workspace_name, fa.access_level
      FROM files f
      JOIN file_acl fa ON fa.file_id = f.id
      JOIN workspaces w ON w.id = f.workspace_id
      WHERE fa.auth_user_id = $1 AND f.status = 'ACTIVE'
    `, [authUserId]);
    return rows;
  },

  /** Set link sharing options for a file */
  async setLinkSharing(fileId, workspaceId, enabled, accessLevel) {
    // Always get/generate the UUID — never clear it once set
    const { rows: [existing] } = await pool.query(`SELECT link_share_id FROM files WHERE id = $1`, [fileId]);
    const linkShareId = (existing && existing.link_share_id) ? existing.link_share_id : uuidv4();

    await pool.query(`
      UPDATE files SET link_enabled = $1, link_access_level = $2, link_share_id = $3
      WHERE id = $4 AND workspace_id = $5
    `, [enabled, accessLevel || 'READ', linkShareId, fileId, workspaceId]);
    return linkShareId;
  },

  /** Get file by link share ID (public link — only when link_enabled=true) */
  async getByLinkShareId(linkShareId) {
    const { rows: [file] } = await pool.query(`
      SELECT f.*, d.device_name, d.status as device_status, ds.storage_path, w.owner_auth_user_id
      FROM files f
      JOIN workspaces w ON w.id = f.workspace_id
      JOIN devices d ON d.id = f.device_id
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE f.link_share_id = $1 AND f.link_enabled = true AND f.status = 'ACTIVE'
    `, [linkShareId]);
    return file || null;
  },

  /** Get file by link share ID regardless of link_enabled (for internal access checks) */
  async getByLinkShareIdAny(linkShareId) {
    const { rows: [file] } = await pool.query(`
      SELECT f.*, d.device_name, d.status as device_status, ds.storage_path, w.owner_auth_user_id
      FROM files f
      JOIN workspaces w ON w.id = f.workspace_id
      JOIN devices d ON d.id = f.device_id
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE f.link_share_id = $1 AND f.status = 'ACTIVE'
    `, [linkShareId]);
    return file || null;
  },

  /** Move a file to targetFolderId */
  async move(fileId, workspaceId, targetFolderId) {
    const { rows: [file] } = await pool.query(
      "SELECT * FROM files WHERE id = $1 AND workspace_id = $2 AND status != 'DELETED'",
      [fileId, workspaceId]
    );
    if (!file) throw new Error('File not found.');

    let newRelPath = file.file_name;
    if (targetFolderId) {
      const folderRelPath = await FolderModel.getRelativePath(targetFolderId);
      if (folderRelPath) {
        newRelPath = `${folderRelPath}/${file.file_name}`;
      }
    }

    const result = await pool.query(`
      UPDATE files SET folder_id = $1, relative_path = $2 WHERE id = $3 AND workspace_id = $4
    `, [targetFolderId || null, newRelPath, fileId, workspaceId]);
    return result.rowCount > 0;
  },

  /** Copy a file into targetFolderId */
  async copy(fileId, workspaceId, targetFolderId, createdBy) {
    const { rows: [file] } = await pool.query(
      "SELECT * FROM files WHERE id = $1 AND workspace_id = $2 AND status != 'DELETED'",
      [fileId, workspaceId]
    );
    if (!file) throw new Error('File not found.');

    let targetFileName = file.file_name;
    const { rows: existing } = await pool.query(
      `SELECT id FROM files WHERE workspace_id = $1 AND (folder_id = $2 OR ($2::int IS NULL AND folder_id IS NULL)) AND file_name = $3 AND status != 'DELETED'`,
      [workspaceId, targetFolderId || null, targetFileName]
    );
    if (existing.length > 0) {
      const extDot = file.file_extension ? `.${file.file_extension}` : '';
      const baseName = (extDot && file.file_name.endsWith(extDot)) ? file.file_name.slice(0, -extDot.length) : file.file_name;
      targetFileName = `${baseName} (Copy)${extDot}`;
    }

    let newRelPath = targetFileName;
    if (targetFolderId) {
      const folderRelPath = await FolderModel.getRelativePath(targetFolderId);
      if (folderRelPath) {
        newRelPath = `${folderRelPath}/${targetFileName}`;
      }
    }

    const result = await pool.query(`
      INSERT INTO files (workspace_id, device_id, folder_id, file_name, file_extension, mime_type, file_size, file_hash, relative_path, status, created_by_auth_user_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACTIVE', $10) RETURNING id
    `, [workspaceId, file.device_id || null, targetFolderId || null, targetFileName, file.file_extension, file.mime_type, file.file_size, file.file_hash, newRelPath, createdBy]);

    return result.rows[0].id;
  }
};

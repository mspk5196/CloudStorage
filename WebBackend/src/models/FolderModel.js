import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const FolderModel = {
  /** List all folders in a workspace (flat list — client builds tree) */
  async getByWorkspace(workspaceId) {
    const { rows: rows } = await pool.query(`
      SELECT f.id, f.workspace_id, f.device_id, f.parent_folder_id,
             f.name, f.created_by_auth_user_id, f.created_at, f.updated_at,
             f.link_share_id, f.link_enabled, f.link_access_level,
             d.device_name
      FROM folders f
      LEFT JOIN devices d ON d.id = f.device_id
      WHERE f.workspace_id = $1 AND (f.status IS DISTINCT FROM 'DELETED')
      ORDER BY f.parent_folder_id IS NULL DESC, f.name ASC
    `, [workspaceId]);
    return rows;
  },

  /** Get a single folder by ID */
  async getById(folderId, workspaceId) {
    const { rows: [folder] } = await pool.query(`
      SELECT f.*, d.device_name
      FROM folders f
      LEFT JOIN devices d ON d.id = f.device_id
      WHERE f.id = $1 AND f.workspace_id = $2 AND (f.status IS DISTINCT FROM 'DELETED')
    `, [folderId, workspaceId]);
    return folder || null;
  },

  /** Recursively resolve full path for a folder */
  async getRelativePath(folderId) {
    let path = '';
    let currentId = folderId;
    while (currentId) {
      const { rows: [folder] } = await pool.query(`SELECT name, parent_folder_id FROM folders WHERE id = $1`, [currentId]);
      if (!folder) break;
      path = path ? `${folder.name}/${path}` : folder.name;
      currentId = folder.parent_folder_id;
    }
    return path;
  },

  /** Create a new folder */
  async create({ workspaceId, deviceId, parentFolderId, name, createdBy }) {
    const result = await pool.query(`
      INSERT INTO folders (workspace_id, device_id, parent_folder_id, name, created_by_auth_user_id)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [workspaceId, deviceId || null, parentFolderId || null, name.trim(), createdBy]);
    return await FolderModel.getById(result.rows[0].id, workspaceId);
  },

  /** Synchronize relative_path of all descendant active files after a folder rename/move */
  async syncDescendantFilePaths(folderId, workspaceId) {
    const newRootRelPath = await this.getRelativePath(folderId);
    if (!newRootRelPath) return [];

    const { rows } = await pool.query(`
      WITH RECURSIVE tree AS (
        SELECT id, CAST($3 AS text) AS new_path
        FROM folders
        WHERE id = $1 AND workspace_id = $2
        UNION ALL
        SELECT f.id, t.new_path || '/' || f.name AS new_path
        FROM folders f
        JOIN tree t ON f.parent_folder_id = t.id
        WHERE f.workspace_id = $2 AND (f.status IS DISTINCT FROM 'DELETED')
      )
      SELECT fi.id, fi.device_id, fi.relative_path AS old_path, t.new_path || '/' || fi.file_name AS new_path
      FROM files fi
      JOIN tree t ON fi.folder_id = t.id
      WHERE fi.workspace_id = $2 AND fi.status != 'DELETED'
    `, [folderId, workspaceId, newRootRelPath]);

    const moves = [];
    for (const row of rows) {
      if (row.old_path !== row.new_path) {
        await pool.query(
          `UPDATE files SET relative_path = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [row.new_path, row.id]
        );
        moves.push({ deviceId: row.device_id, oldPath: row.old_path, newPath: row.new_path });
      }
    }
    return moves;
  },

  /** Rename a folder */
  async rename(folderId, workspaceId, newName) {
    const result = await pool.query(`
      UPDATE folders SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND workspace_id = $3
    `, [newName.trim(), folderId, workspaceId]);
    if (result.rowCount === 0) return null;
    return await this.syncDescendantFilePaths(folderId, workspaceId);
  },

  /**
   * Soft-delete a folder (move to trash) along with all descendant folders
   * and their files. Children are resolved recursively via parent_folder_id.
   * @returns {number[]} ids of all soft-deleted folder rows
   */
  async softDelete(folderId, workspaceId, deletedByAuthUserId = null) {
    const conn = await pool.connect();
    try {
      // Collect the folder and all descendants (recursive CTE)
      const { rows } = await conn.query(`
        WITH RECURSIVE subfolders AS (
          SELECT id FROM folders WHERE id = $1 AND workspace_id = $2
          UNION ALL
          SELECT f.id FROM folders f
          JOIN subfolders s ON f.parent_folder_id = s.id
          WHERE f.workspace_id = $2 AND (f.status IS DISTINCT FROM 'DELETED')
        )
        SELECT id FROM subfolders
      `, [folderId, workspaceId]);
      const ids = rows.map((r) => r.id);
      if (ids.length === 0) return [];

      await conn.query(`
        UPDATE folders
        SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP,
            deleted_by_auth_user_id = $1
        WHERE workspace_id = $2 AND id = ANY($3::bigint[])
      `, [deletedByAuthUserId, workspaceId, ids]);

      await conn.query(`
        UPDATE files
        SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP,
            deleted_by_auth_user_id = $1, link_enabled = false
        WHERE workspace_id = $2 AND folder_id = ANY($3::bigint[]) AND status = 'ACTIVE'
      `, [deletedByAuthUserId, workspaceId, ids]);

      return ids;
    } finally {
      conn.release();
    }
  },

  /** List soft-deleted (trashed) folders for a workspace. */
  async getDeletedByWorkspace(workspaceId, { limit = 200, offset = 0 } = {}) {
    const { rows } = await pool.query(`
      SELECT id, workspace_id, parent_folder_id, name, status, deleted_at,
             deleted_by_auth_user_id
      FROM folders
      WHERE workspace_id = $1 AND status = 'DELETED'
      ORDER BY deleted_at DESC NULLS LAST
      LIMIT $2 OFFSET $3
    `, [workspaceId, limit, offset]);
    return rows;
  },

  /**
   * Restore a trashed folder and its descendants + contained files.
   * If the original parent was also deleted, restores to root (parent NULL).
   */
  async restore(folderId, workspaceId) {
    const conn = await pool.connect();
    try {
      const { rows: [folder] } = await conn.query(`
        SELECT id, parent_folder_id FROM folders
        WHERE id = $1 AND workspace_id = $2 AND status = 'DELETED'
      `, [folderId, workspaceId]);
      if (!folder) return null;

      // If parent is itself in trash, restore to root instead.
      let parentId = folder.parent_folder_id;
      if (parentId != null) {
        const { rows: [parent] } = await conn.query(
          `SELECT status FROM folders WHERE id = $1`, [parentId]
        );
        if (!parent || parent.status === 'DELETED') parentId = null;
      }

      // Restore descendants recursively
      await conn.query(`
        WITH RECURSIVE subfolders AS (
          SELECT id FROM folders WHERE id = $1
          UNION ALL
          SELECT f.id FROM folders f JOIN subfolders s ON f.parent_folder_id = s.id
        )
        UPDATE folders SET status = 'ACTIVE', deleted_at = NULL,
               deleted_by_auth_user_id = NULL
        WHERE id IN (SELECT id FROM subfolders)
      `, [folderId]);

      // Set (possibly relocated) parent on the restored root only.
      await conn.query(
        `UPDATE folders SET parent_folder_id = $1 WHERE id = $2`,
        [parentId, folderId]
      );

      // Restore files directly inside any of the restored folders
      await conn.query(`
        WITH RECURSIVE subfolders AS (
          SELECT id FROM folders WHERE id = $1
          UNION ALL
          SELECT f.id FROM folders f JOIN subfolders s ON f.parent_folder_id = s.id
        )
        UPDATE files SET status = 'ACTIVE', deleted_at = NULL,
               deleted_by_auth_user_id = NULL
        WHERE status = 'DELETED' AND folder_id IN (SELECT id FROM subfolders)
      `, [folderId]);

      return { ...folder, parent_folder_id: parentId };
    } catch (err) {
      throw err;
    } finally {
      conn.release();
    }
  },

  /**
   * Delete a folder and ALL children recursively (MySQL CASCADE handles files).
   * Also removes all folder_acl entries (CASCADE).
   */
  async delete(folderId, workspaceId) {
    const result = await pool.query(`
      DELETE FROM folders WHERE id = $1 AND workspace_id = $2
    `, [folderId, workspaceId]);
    return result.rowCount > 0;
  },

  /**
   * Set link sharing options for a folder.
   * @param {object} opts - same optional fields as FileModel.setLinkSharing
   */
  async setLinkSharing(folderId, workspaceId, enabled, accessLevel, {
    passwordHash = undefined, expiresAt = undefined, maxDownloads = undefined,
  } = {}) {
    // Always get/generate the UUID — never clear it once set
    const { rows: [existing] } = await pool.query(`SELECT link_share_id FROM folders WHERE id = $1`, [folderId]);
    const linkShareId = (existing && existing.link_share_id) ? existing.link_share_id : uuidv4();

    const setClauses = ['link_enabled = $1', 'link_access_level = $2', 'link_share_id = $3'];
    const params = [enabled, accessLevel || 'READ', linkShareId];
    if (passwordHash !== undefined) { params.push(passwordHash); setClauses.push(`link_password_hash = $${params.length}`); }
    if (expiresAt !== undefined)    { params.push(expiresAt);    setClauses.push(`link_expires_at = $${params.length}`); }
    if (maxDownloads !== undefined) {
      params.push(maxDownloads);
      setClauses.push(`link_max_downloads = $${params.length}`);
      setClauses.push('link_download_count = 0');
    }

    await pool.query(`
      UPDATE folders SET ${setClauses.join(', ')}
      WHERE id = $${params.length + 1} AND workspace_id = $${params.length + 2}
    `, [...params, folderId, workspaceId]);
    return linkShareId;
  },

  /** Atomically claim one download against the folder link's max-downloads cap. */
  async consumeLinkDownload(linkShareId) {
    const { rows: [folder] } = await pool.query(`
      UPDATE folders
      SET link_download_count = link_download_count + 1
      WHERE link_share_id = $1 AND link_enabled = true
        AND (link_expires_at IS NULL OR link_expires_at > CURRENT_TIMESTAMP)
        AND (link_max_downloads IS NULL OR link_download_count < link_max_downloads)
      RETURNING id
    `, [linkShareId]);
    return !!folder;
  },

  /** Get folder by link share ID (public — only when link_enabled=true) */
  async getByLinkShareId(linkShareId) {
    const { rows: [folder] } = await pool.query(`
      SELECT f.*, d.device_name, w.owner_auth_user_id
      FROM folders f
      JOIN workspaces w ON w.id = f.workspace_id
      LEFT JOIN devices d ON d.id = f.device_id
      WHERE f.link_share_id = $1 AND f.link_enabled = true
    `, [linkShareId]);
    return folder || null;
  },

  /** Get folder by link share ID regardless of link_enabled (for restricted link access) */
  async getByLinkShareIdAny(linkShareId) {
    const { rows: [folder] } = await pool.query(`
      SELECT f.*, d.device_name, w.owner_auth_user_id
      FROM folders f
      JOIN workspaces w ON w.id = f.workspace_id
      LEFT JOIN devices d ON d.id = f.device_id
      WHERE f.link_share_id = $1
    `, [linkShareId]);
    return folder || null;
  },

  /** Check if targetFolderId is equal to folderId or a descendant of folderId */
  async isDescendant(folderId, targetFolderId) {
    if (!targetFolderId) return false;
    let currentId = parseInt(targetFolderId, 10);
    const targetId = parseInt(folderId, 10);
    if (!Number.isFinite(currentId) || !Number.isFinite(targetId)) return false;
    while (currentId) {
      if (currentId === targetId) return true;
      const { rows: [f] } = await pool.query('SELECT parent_folder_id FROM folders WHERE id = $1', [currentId]);
      if (!f) break;
      currentId = f.parent_folder_id != null ? parseInt(f.parent_folder_id, 10) : null;
    }
    return false;
  },

  /** Move a folder to targetFolderId */
  async move(folderId, workspaceId, targetFolderId) {
    const isInvalid = await this.isDescendant(folderId, targetFolderId);
    if (isInvalid) {
      throw new Error('Cannot move a folder into itself or a subfolder of itself.');
    }
    const result = await pool.query(`
      UPDATE folders SET parent_folder_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND workspace_id = $3
    `, [targetFolderId || null, folderId, workspaceId]);
    if (result.rowCount === 0) return null;
    return await this.syncDescendantFilePaths(folderId, workspaceId);
  },

  /** Copy a folder and all its contents recursively into targetFolderId */
  async copy(folderId, workspaceId, targetFolderId, createdBy) {
    const isInvalid = await this.isDescendant(folderId, targetFolderId);
    if (isInvalid) {
      throw new Error('Cannot copy a folder into itself or a subfolder of itself.');
    }

    const { rows: [srcFolder] } = await pool.query(
      'SELECT * FROM folders WHERE id = $1 AND workspace_id = $2',
      [folderId, workspaceId]
    );
    if (!srcFolder) throw new Error('Source folder not found.');

    const parentRelPath = targetFolderId ? await this.getRelativePath(targetFolderId) : '';
    const fileCopies = [];

    const cloneFolder = async (srcF, parentId, folderRelPath) => {
      const newFolderRes = await pool.query(`
        INSERT INTO folders (workspace_id, device_id, parent_folder_id, name, created_by_auth_user_id)
        VALUES ($1, $2, $3, $4, $5) RETURNING id
      `, [workspaceId, srcF.device_id || null, parentId, srcF.name, createdBy]);
      const newFolderId = newFolderRes.rows[0].id;

      const { rows: childFiles } = await pool.query(
        "SELECT * FROM files WHERE folder_id = $1 AND workspace_id = $2 AND status != 'DELETED'",
        [srcF.id, workspaceId]
      );
      for (const cf of childFiles) {
        const newRelPath = folderRelPath ? `${folderRelPath}/${cf.file_name}` : cf.file_name;
        await pool.query(`
          INSERT INTO files (workspace_id, device_id, folder_id, file_name, file_extension, mime_type, file_size, file_hash, relative_path, status, created_by_auth_user_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACTIVE', $10)
        `, [workspaceId, cf.device_id || null, newFolderId, cf.file_name, cf.file_extension, cf.mime_type, cf.file_size, cf.file_hash, newRelPath, createdBy]);
        if (cf.device_id && cf.relative_path) {
          fileCopies.push({ deviceId: cf.device_id, oldPath: cf.relative_path, newPath: newRelPath });
        }
      }

      const { rows: childFolders } = await pool.query(
        'SELECT * FROM folders WHERE parent_folder_id = $1 AND workspace_id = $2',
        [srcF.id, workspaceId]
      );
      for (const subF of childFolders) {
        await cloneFolder(subF, newFolderId, `${folderRelPath}/${subF.name}`);
      }

      return newFolderId;
    };

    const rootRelPath = parentRelPath ? `${parentRelPath}/${srcFolder.name}` : srcFolder.name;
    const newFolderId = await cloneFolder(srcFolder, targetFolderId || null, rootRelPath);
    return { newFolderId, fileCopies };
  },

  /** Get folders explicitly shared with a user (inbound: direct ACL + group ACL) */
  async getSharedFolders(authUserId, userEmail) {
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';
    const { rows } = await pool.query(`
      SELECT DISTINCT ON (fd.id)
        fd.*,
        w.name AS workspace_name,
        src.access_level,
        src.shared_via_group,
        src.expires_at AS share_expires_at,
        src.granted_by
      FROM folders fd
      JOIN workspaces w ON w.id = fd.workspace_id
      JOIN (
        SELECT fa.folder_id, fa.access_level, NULL::text AS shared_via_group, fa.expires_at, fa.granted_by, 1 AS priority
        FROM folder_acl fa
        WHERE (
          ($1 <> '' AND (fa.auth_user_id = $1 OR lower(fa.auth_user_id) = lower($1)))
          OR ($2 <> '' AND (lower(fa.email) = lower($2) OR lower(fa.auth_user_id) = lower($2)))
        )
          AND fa.access_level <> 'DENY'
          AND (fa.expires_at IS NULL OR fa.expires_at > NOW())
        UNION ALL
        SELECT gfa.folder_id, gfa.access_level, wg.name AS shared_via_group, gfa.expires_at, gfa.granted_by, 2 AS priority
        FROM group_folder_acl gfa
        JOIN workspace_groups wg ON wg.id = gfa.group_id
        JOIN workspace_group_members wgm ON wgm.group_id = gfa.group_id
        WHERE (
          ($1 <> '' AND (wgm.auth_user_id = $1 OR lower(wgm.auth_user_id) = lower($1)))
          OR ($2 <> '' AND lower(wgm.email) = lower($2))
        )
          AND gfa.access_level <> 'DENY'
          AND (gfa.expires_at IS NULL OR gfa.expires_at > NOW())
          AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
      ) src ON src.folder_id = fd.id
      WHERE fd.status != 'DELETED'
        AND NOT EXISTS (
          SELECT 1 FROM folder_acl d
          WHERE d.folder_id = fd.id
            AND d.access_level = 'DENY'
            AND (d.expires_at IS NULL OR d.expires_at > NOW())
            AND (
              ($1 <> '' AND (d.auth_user_id = $1 OR lower(d.auth_user_id) = lower($1)))
              OR ($2 <> '' AND lower(d.email) = lower($2))
            )
        )
      ORDER BY fd.id, src.priority ASC, fd.created_at DESC
    `, [uid, email]);
    return rows;
  },

  /** Get folders shared by this user with others (outbound) */
  async getOutboundSharedFolders(authUserId) {
    const uid = authUserId ? String(authUserId) : '';
    if (!uid) return [];
    const { rows } = await pool.query(`
      SELECT
        fd.*,
        w.name AS workspace_name,
        MAX(fa.access_level) AS access_level,
        COUNT(DISTINCT fa.id)::int AS recipient_count,
        ARRAY_REMOVE(ARRAY_AGG(DISTINCT COALESCE(fa.email, fa.auth_user_id)), NULL) AS shared_with
      FROM folders fd
      JOIN folder_acl fa ON fa.folder_id = fd.id
      JOIN workspaces w ON w.id = fd.workspace_id
      WHERE (fd.created_by_auth_user_id = $1 OR w.owner_auth_user_id = $1 OR fa.granted_by = $1)
        AND fd.status != 'DELETED'
        AND fa.access_level <> 'DENY'
      GROUP BY fd.id, w.name
      ORDER BY fd.created_at DESC
    `, [uid]);
    return rows;
  }
};


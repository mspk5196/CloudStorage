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
      WHERE f.workspace_id = $1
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
      WHERE f.id = $1 AND f.workspace_id = $2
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

  /** Rename a folder */
  async rename(folderId, workspaceId, newName) {
    const result = await pool.query(`
      UPDATE folders SET name = $1 WHERE id = $2 AND workspace_id = $3
    `, [newName.trim(), folderId, workspaceId]);
    return result.rowCount > 0;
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

  /** Set link sharing options for a folder */
  async setLinkSharing(folderId, workspaceId, enabled, accessLevel) {
    // Always get/generate the UUID — never clear it once set
    const { rows: [existing] } = await pool.query(`SELECT link_share_id FROM folders WHERE id = $1`, [folderId]);
    const linkShareId = (existing && existing.link_share_id) ? existing.link_share_id : uuidv4();

    await pool.query(`
      UPDATE folders SET link_enabled = $1, link_access_level = $2, link_share_id = $3
      WHERE id = $4 AND workspace_id = $5
    `, [enabled, accessLevel || 'READ', linkShareId, folderId, workspaceId]);
    return linkShareId;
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
    let currentId = parseInt(targetFolderId);
    const targetId = parseInt(folderId);
    while (currentId) {
      if (currentId === targetId) return true;
      const { rows: [f] } = await pool.query('SELECT parent_folder_id FROM folders WHERE id = $1', [currentId]);
      if (!f) break;
      currentId = f.parent_folder_id;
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
      UPDATE folders SET parent_folder_id = $1 WHERE id = $2 AND workspace_id = $3
    `, [targetFolderId || null, folderId, workspaceId]);
    return result.rowCount > 0;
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

    const cloneFolder = async (srcF, parentId) => {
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
        await pool.query(`
          INSERT INTO files (workspace_id, device_id, folder_id, file_name, file_extension, mime_type, file_size, file_hash, relative_path, status, created_by_auth_user_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACTIVE', $10)
        `, [workspaceId, cf.device_id || null, newFolderId, cf.file_name, cf.file_extension, cf.mime_type, cf.file_size, cf.file_hash, cf.relative_path, createdBy]);
      }

      const { rows: childFolders } = await pool.query(
        'SELECT * FROM folders WHERE parent_folder_id = $1 AND workspace_id = $2',
        [srcF.id, workspaceId]
      );
      for (const subF of childFolders) {
        await cloneFolder(subF, newFolderId);
      }

      return newFolderId;
    };

    return await cloneFolder(srcFolder, targetFolderId || null);
  }
};


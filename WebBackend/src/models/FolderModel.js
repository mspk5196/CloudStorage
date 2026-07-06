import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const FolderModel = {
  /** List all folders in a workspace (flat list — client builds tree) */
  async getByWorkspace(workspaceId) {
    const { rows: rows } = await pool.query(`
      SELECT f.id, f.workspace_id, f.device_id, f.parent_folder_id,
             f.name, f.created_by_auth_user_id, f.created_at, f.updated_at,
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
};

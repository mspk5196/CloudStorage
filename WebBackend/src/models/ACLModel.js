import pool from '../config/db.js';
import { WorkspaceModel } from './WorkspaceModel.js';
import { FolderModel } from './FolderModel.js';

export const ACLModel = {
  /**
   * Get all ACL entries for a specific folder.
   * Includes a summary of who granted access (for admin UI).
   */
  async getForFolder(folderId) {
    const { rows: rows } = await pool.query(`
      SELECT fa.*
      FROM folder_acl fa
      WHERE fa.folder_id = $1
      ORDER BY fa.created_at ASC
    `, [folderId]);
    return rows;
  },

  /**
   * Set access for a member on a folder (upsert).
   * @param {number} folderId
   * @param {number} workspaceId
   * @param {string} authUserId      — the member being granted access
   * @param {'READ'|'WRITE'|'FULL'} accessLevel
   * @param {number|null} storageLimitBytes — null = unlimited
   * @param {string} grantedBy       — admin's auth_user_id
   */
  async setAccess(folderId, workspaceId, authUserId, accessLevel, storageLimitBytes, grantedBy) {
    await pool.query(`
      INSERT INTO folder_acl (folder_id, workspace_id, auth_user_id, access_level, storage_limit_bytes, granted_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (folder_id, auth_user_id) DO UPDATE SET
        access_level        = EXCLUDED.access_level,
        storage_limit_bytes = EXCLUDED.storage_limit_bytes,
        granted_by          = EXCLUDED.granted_by,
        updated_at          = CURRENT_TIMESTAMP RETURNING id
    `, [folderId, workspaceId, authUserId, accessLevel, storageLimitBytes ?? null, grantedBy]);
  },

  /** Revoke a member's access to a folder */
  async revokeAccess(folderId, authUserId) {
    const result = await pool.query(`
      DELETE FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2
    `, [folderId, authUserId]);
    return result.rowCount > 0;
  },

  // ---------------- FILE ACL ---------------- //
  async getForFile(fileId) {
    const { rows } = await pool.query(`
      SELECT fa.*
      FROM file_acl fa
      WHERE fa.file_id = $1
      ORDER BY fa.created_at ASC
    `, [fileId]);
    return rows;
  },

  async setFileAccess(fileId, workspaceId, authUserId, accessLevel) {
    await pool.query(`
      INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (file_id, auth_user_id) DO UPDATE SET
        access_level = EXCLUDED.access_level
    `, [fileId, workspaceId, authUserId, accessLevel]);
  },

  async revokeFileAccess(fileId, authUserId) {
    const result = await pool.query(`
      DELETE FROM file_acl WHERE file_id = $1 AND auth_user_id = $2
    `, [fileId, authUserId]);
    return result.rowCount > 0;
  },

  async checkFileAccess(fileId, authUserId, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required  = levelRank[requiredLevel] || 1;

    const { rows: [row] } = await pool.query(`
      SELECT * FROM file_acl
      WHERE file_id = $1 AND auth_user_id = $2
      LIMIT 1
    `, [fileId, authUserId]);

    if (!row) return null;
    const granted = levelRank[row.access_level] || 0;
    return granted >= required ? row : null;
  },
  // ------------------------------------------ //

  /**
   * Check if a user has at least the required access level on a folder.
   * Workspace owners always pass (handled at route level).
   * Returns the ACL row or null if no access.
   */
  async checkAccess(folderId, authUserId, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required  = levelRank[requiredLevel] || 1;

    const { rows: [row] } = await pool.query(`
      SELECT * FROM folder_acl
      WHERE folder_id = $1 AND auth_user_id = $2
      LIMIT 1
    `, [folderId, authUserId]);

    if (!row) return null;
    const granted = levelRank[row.access_level] || 0;
    return granted >= required ? row : null;
  },

  /**
   * Check access with inheritance.
   * 1. If user is workspace owner -> FULL
   * 2. Walk up the folder tree; if explicit ACL found, enforce it.
   * 3. If root reached without explicit ACL, check base workspace role.
   */
  async checkInheritedAccess(folderId, workspaceId, authUserId, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required = levelRank[requiredLevel] || 1;

    // 1. Check if workspace owner
    const ws = await WorkspaceModel.getById(workspaceId, authUserId);
    if (!ws) return false; // not even in workspace
    if (ws.is_owner) return true; // Owner always passes

    // 2. Check File ACL if fileId is provided (wait, this method only takes folderId right now)
    // We will assume this is for folder inherited access. If it's a file, we should check file ACL first before calling this.

    // 3. Walk up the folder tree
    let currentId = folderId;
    while (currentId) {
      const explicit = await this.checkAccess(currentId, authUserId, requiredLevel);
      if (explicit) return true; // Passed explicit check
      
      // Check if there was ANY explicit rule for this user on this folder
      const { rows: [row] } = await pool.query(
        'SELECT access_level FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2',
        [currentId, authUserId]
      );
      // If a rule exists but wasn't high enough, access is denied (overrides parent/workspace).
      if (row) return false;

      // Move up to parent
      const { rows: [folder] } = await pool.query('SELECT parent_folder_id FROM folders WHERE id = $1', [currentId]);
      if (!folder) break;
      currentId = folder.parent_folder_id;
    }

    // 3. Fallback to base workspace role if no explicit folder ACL was found
    if (!ws.role_name) return false;
    
    // Map base roles to access levels
    // Typically: Viewer -> READ, Editor -> WRITE, Admin -> FULL
    let baseLevel = 0;
    const roleName = ws.role_name.toLowerCase();
    if (roleName.includes('viewer')) baseLevel = 1; // READ
    else if (roleName.includes('editor')) baseLevel = 2; // WRITE
    else if (roleName.includes('admin') || roleName.includes('owner')) baseLevel = 3; // FULL
    else baseLevel = 1; // Default to READ if unknown role

    return baseLevel >= required;
  },

  async checkFileInheritedAccess(fileId, folderId, workspaceId, authUserId, requiredLevel) {
    // 1. Check workspace owner
    const ws = await WorkspaceModel.getById(workspaceId, authUserId);
    if (!ws) return false;
    if (ws.is_owner) return true;

    // 2. Check explicit file ACL
    const explicitFile = await this.checkFileAccess(fileId, authUserId, requiredLevel);
    if (explicitFile) return true;

    // Check if there was ANY explicit file rule for this user
    const { rows: [row] } = await pool.query(
      'SELECT access_level FROM file_acl WHERE file_id = $1 AND auth_user_id = $2',
      [fileId, authUserId]
    );
    // If a rule exists but wasn't high enough, access is denied (overrides folder/workspace).
    if (row) return false;

    // 3. Fallback to folder inheritance
    return await this.checkInheritedAccess(folderId, workspaceId, authUserId, requiredLevel);
  }
};

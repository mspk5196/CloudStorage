import pool from '../config/db.js';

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
      ON DUPLICATE KEY UPDATE
        access_level        = VALUES(access_level),
        storage_limit_bytes = VALUES(storage_limit_bytes),
        granted_by          = VALUES(granted_by),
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
};

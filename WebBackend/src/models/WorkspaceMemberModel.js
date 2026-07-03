import pool from '../config/db.js';

export const WorkspaceMemberModel = {
  /**
   * Add a member to a workspace.
   * Finds or creates a default "Member" role for the workspace.
   * @param {number} workspaceId
   * @param {string} authUserId  — the user being added
   * @param {string} addedBy     — the admin's auth_user_id
   * @param {number|null} roleId — explicit role; if null, uses default Member role
   */
  async addMember(workspaceId, authUserId, addedBy, roleId = null) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Ensure a default "Member" role exists for this workspace
      let targetRoleId = roleId;
      if (!targetRoleId) {
        const [[memberRole]] = await conn.query(`
          SELECT id FROM roles
          WHERE workspace_id = ? AND name = 'Member'
          LIMIT 1
        `, [workspaceId]);

        if (memberRole) {
          targetRoleId = memberRole.id;
        } else {
          // Create default Member role with basic permissions
          const [roleResult] = await conn.query(`
            INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id)
            VALUES (?, 'Member', 'Default member role', 1, ?)
          `, [workspaceId, addedBy]);
          targetRoleId = roleResult.insertId;

          // Grant VIEW_FILES and DOWNLOAD_FILES by default
          await conn.query(`
            INSERT IGNORE INTO role_permissions (role_id, permission_id)
            SELECT ?, id FROM permissions WHERE code IN ('VIEW_FILES', 'DOWNLOAD_FILES')
          `, [targetRoleId]);
        }
      }

      // Insert the member (ignore duplicate — idempotent)
      await conn.query(`
        INSERT IGNORE INTO workspace_members (workspace_id, auth_user_id, role_id)
        VALUES (?, ?, ?)
      `, [workspaceId, authUserId, targetRoleId]);

      await conn.commit();

      const [[member]] = await conn.query(`
        SELECT wm.*, r.name AS role_name
        FROM workspace_members wm
        JOIN roles r ON r.id = wm.role_id
        WHERE wm.workspace_id = ? AND wm.auth_user_id = ?
      `, [workspaceId, authUserId]);

      return member;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Remove a member from a workspace. Cannot remove the owner. */
  async removeMember(workspaceId, authUserId, ownerAuthUserId) {
    if (authUserId === ownerAuthUserId) {
      throw new Error('Cannot remove the workspace owner');
    }
    const [result] = await pool.query(`
      DELETE FROM workspace_members
      WHERE workspace_id = ? AND auth_user_id = ?
    `, [workspaceId, authUserId]);
    return result.affectedRows > 0;
  },

  /** Change a member's role */
  async changeMemberRole(workspaceId, authUserId, roleId) {
    // Verify the role belongs to this workspace
    const [[role]] = await pool.query(`
      SELECT id FROM roles WHERE id = ? AND workspace_id = ?
    `, [roleId, workspaceId]);
    if (!role) throw new Error('Role not found in this workspace');

    const [result] = await pool.query(`
      UPDATE workspace_members SET role_id = ?
      WHERE workspace_id = ? AND auth_user_id = ?
    `, [roleId, workspaceId, authUserId]);
    return result.affectedRows > 0;
  },

  /** Get all roles defined for a workspace */
  async getRoles(workspaceId) {
    const [rows] = await pool.query(`
      SELECT r.*, COUNT(rp.permission_id) AS permission_count
      FROM roles r
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      WHERE r.workspace_id = ?
      GROUP BY r.id
      ORDER BY r.created_at ASC
    `, [workspaceId]);
    return rows;
  },
};

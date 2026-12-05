import pool from '../config/db.js';
import { ROLE_PRESETS } from '../middleware/workspaceAuth.js';

export const WorkspaceMemberModel = {
  /**
   * Ensure built-in preset roles (Admin, Editor, Viewer, Restricted) exist for a workspace.
   */
  async ensureDefaultRoles(workspaceId, createdBy) {
    const presets = [
      { name: 'Admin', description: 'Can manage members, groups, devices, and files', capabilities: ROLE_PRESETS.Admin, isDefault: false },
      { name: 'Editor', description: 'Can upload, edit, and share files', capabilities: ROLE_PRESETS.Editor, isDefault: false },
      { name: 'Viewer', description: 'Can view and download files', capabilities: ROLE_PRESETS.Viewer, isDefault: true },
      { name: 'Restricted', description: 'Only sees explicitly shared files and folders', capabilities: ROLE_PRESETS.Restricted, isDefault: false },
    ];

    for (const p of presets) {
      const { rows: [existing] } = await pool.query(
        'SELECT id, capabilities FROM roles WHERE workspace_id = $1 AND lower(name) = lower($2) LIMIT 1',
        [workspaceId, p.name]
      );
      if (!existing) {
        await pool.query(`
          INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id, capabilities)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [workspaceId, p.name, p.description, p.isDefault, createdBy, JSON.stringify(p.capabilities)]);
      } else if (!existing.capabilities) {
        await pool.query(
          'UPDATE roles SET capabilities = $1 WHERE id = $2',
          [JSON.stringify(p.capabilities), existing.id]
        );
      }
    }
  },

  /**
   * Add a member to a workspace.
   * Finds or creates a default "Member" role for the workspace.
   * @param {number} workspaceId
   * @param {string} authUserId  — the user being added
   * @param {string} addedBy     — the admin's auth_user_id
   * @param {number|null} roleId — explicit role; if null, uses default Member/Viewer role
   */
  async addMember(workspaceId, authUserId, addedBy, roleId = null, name = null, email = null, status = 'INACTIVE', inviteToken = null, inviteTokenExpiresAt = null, storageLimitBytes = null, expiresAt = null) {
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');

      // Ensure a default "Member" role exists for this workspace
      let targetRoleId = roleId;
      if (!targetRoleId) {
        const { rows: [memberRole] } = await conn.query(`
          SELECT id FROM roles
          WHERE workspace_id = $1 AND (name = 'Member' OR is_default = true)
          ORDER BY is_default DESC, id ASC
          LIMIT 1
        `, [workspaceId]);

        if (memberRole) {
          targetRoleId = memberRole.id;
        } else {
          // Create default Member role with basic permissions
          const roleResult = await conn.query(`
            INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id, capabilities)
            VALUES ($1, 'Viewer', 'Can view and download files', true, $2, $3) RETURNING id
          `, [workspaceId, addedBy, JSON.stringify(ROLE_PRESETS.Viewer)]);
          targetRoleId = roleResult.rows[0].id;

          // Grant VIEW_FILES and DOWNLOAD_FILES by default
          await conn.query(`
            INSERT INTO role_permissions (role_id, permission_id)
            SELECT $1, id FROM permissions WHERE code IN ('VIEW_FILES', 'DOWNLOAD_FILES')
            ON CONFLICT (role_id, permission_id) DO NOTHING
          `, [targetRoleId]);
        }
      }

      // Insert the member
      await conn.query(`
        INSERT INTO workspace_members (workspace_id, auth_user_id, role_id, name, email, status, invite_token, invite_token_expires_at, storage_limit_bytes, expires_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (workspace_id, auth_user_id) DO UPDATE SET 
          name = EXCLUDED.name, 
          email = EXCLUDED.email,
          role_id = EXCLUDED.role_id,
          status = EXCLUDED.status,
          invite_token = EXCLUDED.invite_token,
          invite_token_expires_at = EXCLUDED.invite_token_expires_at,
          storage_limit_bytes = EXCLUDED.storage_limit_bytes,
          expires_at = EXCLUDED.expires_at
      `, [workspaceId, authUserId, targetRoleId, name, email, status, inviteToken, inviteTokenExpiresAt, storageLimitBytes, expiresAt]);

      await conn.query('COMMIT');

      const { rows: [member] } = await conn.query(`
        SELECT wm.*, r.name AS role_name, r.capabilities AS role_capabilities
        FROM workspace_members wm
        JOIN roles r ON r.id = wm.role_id
        WHERE wm.workspace_id = $1 AND wm.auth_user_id = $2
      `, [workspaceId, authUserId]);

      return member;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Reconcile email invites to actual UUIDs when the user logs in */
  async reconcileEmailToId(email, authUserId) {
    if (!email || !authUserId) return;
    const result = await pool.query(`
      UPDATE workspace_members 
      SET auth_user_id = $1 
      WHERE (auth_user_id = $2 OR lower(email) = lower($2)) AND auth_user_id <> $1
    `, [authUserId, email]);
    
    // Also reconcile roles just in case
    await pool.query(`
      UPDATE roles 
      SET created_by_auth_user_id = $1 
      WHERE created_by_auth_user_id = $2
    `, [authUserId, email]);

    // Also reconcile group memberships & admin requests added by email
    await pool.query(`
      UPDATE workspace_group_members
      SET auth_user_id = $1
      WHERE (lower(auth_user_id) = lower($2) OR lower(email) = lower($2)) AND auth_user_id <> $1
    `, [authUserId, email]);

    await pool.query(`
      UPDATE group_admin_requests
      SET target_auth_user_id = $1
      WHERE lower(target_email) = lower($2) AND (target_auth_user_id IS NULL OR target_auth_user_id <> $1)
    `, [authUserId, email]);
    
    return result.rowCount;
  },

  /** Remove a member from a workspace. Cannot remove the owner. */
  async removeMember(workspaceId, authUserId, ownerAuthUserId) {
    if (authUserId === ownerAuthUserId) {
      throw new Error('Cannot remove the workspace owner');
    }
    const result = await pool.query(`
      DELETE FROM workspace_members
      WHERE workspace_id = $1 AND auth_user_id = $2
    `, [workspaceId, authUserId]);
    return result.rowCount > 0;
  },

  /** Change a member's role */
  async changeMemberRole(workspaceId, authUserId, roleId) {
    // Verify the role belongs to this workspace
    const { rows: [role] } = await pool.query(`
      SELECT id FROM roles WHERE id = $1 AND workspace_id = $2
    `, [roleId, workspaceId]);
    if (!role) throw new Error('Role not found in this workspace');

    const result = await pool.query(`
      UPDATE workspace_members SET role_id = $1
      WHERE workspace_id = $2 AND auth_user_id = $3
    `, [roleId, workspaceId, authUserId]);
    return result.rowCount > 0;
  },

  /** Get all roles defined for a workspace */
  async getRoles(workspaceId) {
    const { rows: rows } = await pool.query(`
      SELECT r.*, COUNT(rp.permission_id) AS permission_count,
             COUNT(DISTINCT wm.id)::int AS member_count
      FROM roles r
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      LEFT JOIN workspace_members wm ON wm.role_id = r.id
      WHERE r.workspace_id = $1
      GROUP BY r.id
      ORDER BY r.created_at ASC
    `, [workspaceId]);
    return rows;
  },

  async createRole(workspaceId, { name, description = '', capabilities = {}, createdBy }) {
    const { rows: [role] } = await pool.query(`
      INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id, capabilities)
      VALUES ($1, $2, $3, false, $4, $5)
      RETURNING *
    `, [workspaceId, name.trim(), description, createdBy, JSON.stringify(capabilities)]);
    return role;
  },

  async updateRole(workspaceId, roleId, { name, description, capabilities }) {
    const sets = [];
    const params = [];
    if (name !== undefined) { params.push(name.trim()); sets.push(`name = $${params.length}`); }
    if (description !== undefined) { params.push(description); sets.push(`description = $${params.length}`); }
    if (capabilities !== undefined) { params.push(JSON.stringify(capabilities)); sets.push(`capabilities = $${params.length}`); }
    if (sets.length === 0) return null;

    params.push(roleId, workspaceId);
    const { rows: [updated] } = await pool.query(`
      UPDATE roles SET ${sets.join(', ')}
      WHERE id = $${params.length - 1} AND workspace_id = $${params.length}
      RETURNING *
    `, params);
    return updated || null;
  },

  async deleteRole(workspaceId, roleId) {
    const { rows: [inUse] } = await pool.query(
      'SELECT COUNT(*)::int AS cnt FROM workspace_members WHERE workspace_id = $1 AND role_id = $2',
      [workspaceId, roleId]
    );
    if (inUse && inUse.cnt > 0) {
      throw new Error('Cannot delete a role currently assigned to members');
    }
    const result = await pool.query(
      'DELETE FROM roles WHERE id = $1 AND workspace_id = $2 AND is_default = false',
      [roleId, workspaceId]
    );
    return result.rowCount > 0;
  },

  /** Update user's name and email across all workspaces they are a member of */
  async syncProfile(authUserId, name, email) {
    if (!authUserId) return;
    try {
      await pool.query(`
        UPDATE workspace_members
        SET name = $1, email = $2
        WHERE auth_user_id = $3
      `, [name || null, email || null, authUserId]);
    } catch (e) {
      console.error('[WorkspaceMemberModel] syncProfile failed:', e);
    }
  },
};

import pool from '../config/db.js';

export const GroupModel = {
  async listByWorkspace(workspaceId) {
    const { rows } = await pool.query(`
      SELECT
        wg.*,
        COUNT(DISTINCT wgm.id)::int AS member_count,
        COALESCE(SUM(wgm.storage_limit_bytes), 0)::bigint AS allocated_member_bytes,
        COALESCE(
          JSON_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
              'auth_user_id', wgm.auth_user_id,
              'name', wgm.name,
              'email', wgm.email,
              'role', wgm.role
            )
          ) FILTER (WHERE wgm.role = 'GROUP_ADMIN'),
          '[]'::json
        ) AS admins
      FROM workspace_groups wg
      LEFT JOIN workspace_group_members wgm
        ON wgm.group_id = wg.id
        AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
      WHERE wg.workspace_id = $1
      GROUP BY wg.id
      ORDER BY wg.created_at ASC
    `, [workspaceId]);
    return rows;
  },

  async getById(groupId, workspaceId) {
    const { rows: [group] } = await pool.query(`
      SELECT * FROM workspace_groups
      WHERE id = $1 AND workspace_id = $2
    `, [groupId, workspaceId]);
    if (!group) return null;

    const { rows: members } = await pool.query(`
      SELECT
        wgm.*,
        COALESCE(
          (SELECT SUM(f.file_size) FROM files f
           WHERE f.workspace_id = $2 AND f.created_by_auth_user_id = wgm.auth_user_id AND f.status = 'ACTIVE'),
          0
        )::bigint AS storage_used_bytes
      FROM workspace_group_members wgm
      WHERE wgm.group_id = $1
      ORDER BY (wgm.role = 'GROUP_ADMIN') DESC, wgm.joined_at ASC
    `, [groupId, workspaceId]);

    const { rows: folderAcls } = await pool.query(`
      SELECT gfa.*, fd.name AS folder_name
      FROM group_folder_acl gfa
      JOIN folders fd ON fd.id = gfa.folder_id
      WHERE gfa.group_id = $1
      ORDER BY fd.name ASC
    `, [groupId]);

    const { rows: fileAcls } = await pool.query(`
      SELECT gfa.*, fl.file_name
      FROM group_file_acl gfa
      JOIN files fl ON fl.id = gfa.file_id
      WHERE gfa.group_id = $1
      ORDER BY fl.file_name ASC
    `, [groupId]);

    return {
      ...group,
      members,
      acls: [
        ...folderAcls.map(a => ({ ...a, item_type: 'folder', item_id: a.folder_id, item_name: a.folder_name })),
        ...fileAcls.map(a => ({ ...a, item_type: 'file', item_id: a.file_id, item_name: a.file_name })),
      ],
    };
  },

  async create({ workspaceId, name, description = null, storageLimitBytes = null, color = '#3b82f6', createdBy, parentGroupId = null, parentFolderId = null }) {
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');

      const { rows: [group] } = await conn.query(`
        INSERT INTO workspace_groups (workspace_id, name, description, storage_limit_bytes, color, created_by, parent_group_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `, [workspaceId, name.trim(), description, storageLimitBytes, color || '#3b82f6', createdBy, parentGroupId]);

      // Create dedicated isolated root folder for this group
      const { rows: [folder] } = await conn.query(`
        INSERT INTO folders (workspace_id, parent_folder_id, name, created_by_auth_user_id, owner_group_id, status)
        VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
        RETURNING id
      `, [workspaceId, parentFolderId, name.trim(), createdBy, group.id]);

      const { rows: [updatedGroup] } = await conn.query(`
        UPDATE workspace_groups SET root_folder_id = $1 WHERE id = $2 RETURNING *
      `, [folder.id, group.id]);

      await conn.query('COMMIT');
      return updatedGroup;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  },

  async update(groupId, workspaceId, { name, description, storageLimitBytes, color }) {
    const sets = ['updated_at = NOW()'];
    const params = [];
    if (name !== undefined) { params.push(name.trim()); sets.push(`name = $${params.length}`); }
    if (description !== undefined) { params.push(description); sets.push(`description = $${params.length}`); }
    if (storageLimitBytes !== undefined) { params.push(storageLimitBytes); sets.push(`storage_limit_bytes = $${params.length}`); }
    if (color !== undefined) { params.push(color); sets.push(`color = $${params.length}`); }

    params.push(groupId, workspaceId);
    const { rows: [updated] } = await pool.query(`
      UPDATE workspace_groups
      SET ${sets.join(', ')}
      WHERE id = $${params.length - 1} AND workspace_id = $${params.length}
      RETURNING *
    `, params);
    return updated || null;
  },

  async remove(groupId, workspaceId) {
    const result = await pool.query(`
      DELETE FROM workspace_groups WHERE id = $1 AND workspace_id = $2
    `, [groupId, workspaceId]);
    return result.rowCount > 0;
  },

  async getAllocatedMemberBytes(groupId, excludeAuthUserId = null) {
    const { rows: [row] } = await pool.query(`
      SELECT COALESCE(SUM(storage_limit_bytes), 0)::bigint AS total
      FROM workspace_group_members
      WHERE group_id = $1
        AND storage_limit_bytes IS NOT NULL
        AND ($2::text IS NULL OR auth_user_id <> $2)
    `, [groupId, excludeAuthUserId]);
    return parseInt(row?.total || 0, 10);
  },

  async addOrUpdateMember(groupId, { authUserId, email = null, name = null, role = 'MEMBER', storageLimitBytes = null, addedBy, expiresAt = null }) {
    const { rows: [member] } = await pool.query(`
      INSERT INTO workspace_group_members (group_id, auth_user_id, email, name, role, storage_limit_bytes, added_by, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (group_id, auth_user_id) DO UPDATE SET
        role = COALESCE(EXCLUDED.role, workspace_group_members.role),
        email = COALESCE(EXCLUDED.email, workspace_group_members.email),
        name = COALESCE(EXCLUDED.name, workspace_group_members.name),
        storage_limit_bytes = EXCLUDED.storage_limit_bytes,
        expires_at = EXCLUDED.expires_at
      RETURNING *
    `, [groupId, authUserId, email, name, role, storageLimitBytes, addedBy, expiresAt]);
    return member;
  },

  async updateMember(groupId, authUserId, { role, storageLimitBytes, expiresAt }) {
    const sets = [];
    const params = [];
    if (role !== undefined) { params.push(role); sets.push(`role = $${params.length}`); }
    if (storageLimitBytes !== undefined) { params.push(storageLimitBytes); sets.push(`storage_limit_bytes = $${params.length}`); }
    if (expiresAt !== undefined) { params.push(expiresAt); sets.push(`expires_at = $${params.length}`); }
    if (sets.length === 0) return null;

    params.push(groupId, authUserId);
    const { rows: [updated] } = await pool.query(`
      UPDATE workspace_group_members
      SET ${sets.join(', ')}
      WHERE group_id = $${params.length - 1} AND auth_user_id = $${params.length}
      RETURNING *
    `, params);
    return updated || null;
  },

  async removeMember(groupId, authUserId) {
    const result = await pool.query(`
      DELETE FROM workspace_group_members WHERE group_id = $1 AND auth_user_id = $2
    `, [groupId, authUserId]);
    return result.rowCount > 0;
  },

  async setFolderAcl(groupId, folderId, accessLevel, grantedBy, expiresAt = null) {
    const { rows: [row] } = await pool.query(`
      INSERT INTO group_folder_acl (group_id, folder_id, access_level, granted_by, expires_at)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (group_id, folder_id) DO UPDATE SET
        access_level = EXCLUDED.access_level,
        granted_by = EXCLUDED.granted_by,
        granted_at = NOW(),
        expires_at = EXCLUDED.expires_at
      RETURNING *
    `, [groupId, folderId, accessLevel, grantedBy, expiresAt]);
    return row;
  },

  async revokeFolderAcl(groupId, folderId) {
    const result = await pool.query(`
      DELETE FROM group_folder_acl WHERE group_id = $1 AND folder_id = $2
    `, [groupId, folderId]);
    return result.rowCount > 0;
  },

  async setFileAcl(groupId, fileId, accessLevel, grantedBy, expiresAt = null) {
    const { rows: [row] } = await pool.query(`
      INSERT INTO group_file_acl (group_id, file_id, access_level, granted_by, expires_at)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (group_id, file_id) DO UPDATE SET
        access_level = EXCLUDED.access_level,
        granted_by = EXCLUDED.granted_by,
        granted_at = NOW(),
        expires_at = EXCLUDED.expires_at
      RETURNING *
    `, [groupId, fileId, accessLevel, grantedBy, expiresAt]);
    return row;
  },

  async revokeFileAcl(groupId, fileId) {
    const result = await pool.query(`
      DELETE FROM group_file_acl WHERE group_id = $1 AND file_id = $2
    `, [groupId, fileId]);
    return result.rowCount > 0;
  },

  // ── Group Admin Change Requests ──────────────────────────────────────────

  async createAdminRequest({ workspaceId, groupId, requestedBy, targetEmail, targetAuthUserId = null, note = null }) {
    const { rows: [row] } = await pool.query(`
      INSERT INTO group_admin_requests (workspace_id, group_id, requested_by, target_email, target_auth_user_id, note)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [workspaceId, groupId, requestedBy, targetEmail.trim(), targetAuthUserId, note]);
    return row;
  },

  async listAdminRequests(workspaceId) {
    const { rows } = await pool.query(`
      SELECT r.*, wg.name AS group_name, wg.parent_group_id
      FROM group_admin_requests r
      JOIN workspace_groups wg ON wg.id = r.group_id
      WHERE r.workspace_id = $1
      ORDER BY (r.status = 'PENDING') DESC, r.created_at DESC
    `, [workspaceId]);
    return rows;
  },

  async getAdminRequestById(requestId, workspaceId) {
    const { rows: [row] } = await pool.query(`
      SELECT r.*, wg.name AS group_name, wg.parent_group_id
      FROM group_admin_requests r
      JOIN workspace_groups wg ON wg.id = r.group_id
      WHERE r.id = $1 AND r.workspace_id = $2
    `, [requestId, workspaceId]);
    return row || null;
  },

  async updateAdminRequestStatus(requestId, { status, reviewedBy, note = null, targetAuthUserId = null }) {
    const { rows: [row] } = await pool.query(`
      UPDATE group_admin_requests
      SET status = $1,
          reviewed_by = $2,
          reviewed_at = NOW(),
          note = COALESCE($3, note),
          target_auth_user_id = COALESCE($4, target_auth_user_id)
      WHERE id = $5
      RETURNING *
    `, [status, reviewedBy, note, targetAuthUserId, requestId]);
    return row || null;
  },
};

import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const WorkspaceModel = {

  /** Get all workspaces where user is owner, direct member, OR group-only member */
  async getByUser(authUserId) {
    const { rows: rows } = await pool.query(`
      SELECT DISTINCT w.*,
        (w.owner_auth_user_id = $1) AS is_owner,
        wm.role_id,
        COALESCE(r.name, CASE WHEN w.owner_auth_user_id = $1 THEN 'Owner' ELSE 'Group Member' END) AS role_name,
        (w.owner_auth_user_id <> $1 AND wm.auth_user_id IS NULL) AS is_group_only
      FROM workspaces w
      LEFT JOIN workspace_members wm
        ON wm.workspace_id = w.id AND wm.auth_user_id = $1 AND wm.status = 'ACTIVE'
      LEFT JOIN roles r ON r.id = wm.role_id
      WHERE (w.status IS DISTINCT FROM 'DELETED')
        AND (
          w.owner_auth_user_id = $1
          OR (wm.auth_user_id = $1 AND wm.status = 'ACTIVE')
          OR EXISTS (
            SELECT 1 FROM workspace_group_members wgm
            JOIN workspace_groups wg ON wg.id = wgm.group_id
            WHERE wg.workspace_id = w.id AND wgm.auth_user_id = $1
              AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
          )
        )
      ORDER BY w.created_at DESC
    `, [authUserId]);
    return rows;
  },

  /** Get single workspace (with ownership, direct membership, OR group membership check) */
  async getById(id, authUserId) {
    if (!id || id === 'undefined' || id === 'null') return null;
    const isNum = /^\d+$/.test(String(id).trim());
    const whereMatch = isNum ? 'w.id = $2' : 'w.uuid = $2';
    const { rows: [row] } = await pool.query(`
      SELECT w.*,
        (w.owner_auth_user_id = $1) AS is_owner,
        (w.owner_auth_user_id <> $1 AND NOT EXISTS (
          SELECT 1 FROM workspace_members wm WHERE wm.workspace_id = w.id AND wm.auth_user_id = $1 AND wm.status = 'ACTIVE'
        )) AS is_group_only
      FROM workspaces w
      WHERE ${whereMatch} AND w.status IS DISTINCT FROM 'DELETED'
        AND (
          w.owner_auth_user_id = $1
          OR EXISTS (
            SELECT 1 FROM workspace_members wm
            WHERE wm.workspace_id = w.id AND wm.auth_user_id = $1 AND wm.status = 'ACTIVE'
          )
          OR EXISTS (
            SELECT 1 FROM workspace_group_members wgm
            JOIN workspace_groups wg ON wg.id = wgm.group_id
            WHERE wg.workspace_id = w.id AND wgm.auth_user_id = $1
              AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
          )
        )
    `, [authUserId, isNum ? Number(id) : String(id).trim()]);
    return row || null;
  },

  /** Check if workspace exists (bypassing member checks for ACL fallback) */
  async checkExists(id) {
    if (!id || id === 'undefined' || id === 'null') return null;
    const isNum = /^\d+$/.test(String(id).trim());
    const query = isNum 
      ? 'SELECT * FROM workspaces WHERE id = $1' 
      : 'SELECT * FROM workspaces WHERE uuid = $1';
    const { rows: [row] } = await pool.query(query, [isNum ? Number(id) : String(id).trim()]);
    return row || null;
  },

  /** Create a new workspace and add owner as a member with an "Owner" role */
  async create({ name, description, authUserId }) {
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');

      const wsUuid = uuidv4();

      // 1. Create workspace
      const wsResult = await conn.query(`
        INSERT INTO workspaces (uuid, name, description, owner_auth_user_id)
        VALUES ($1, $2, $3, $4) RETURNING id
      `, [wsUuid, name, description || null, authUserId]);
      const workspaceId = wsResult.rows[0].id;

      // 2. Create a default "Owner" role for this workspace
      const roleResult = await conn.query(`
        INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id)
        VALUES ($1, 'Owner', 'Full workspace control', false, $2) RETURNING id
      `, [workspaceId, authUserId]);
      const ownerRoleId = roleResult.rows[0].id;

      // 3. Assign all permissions to Owner role
      await conn.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT $1, id FROM permissions
      `, [ownerRoleId]);

      // 4. Add owner as workspace member
      try {
        await conn.query(`
          INSERT INTO workspace_members (workspace_id, auth_user_id, role_id, status)
          VALUES ($1, $2, $3, 'ACTIVE') RETURNING id
        `, [workspaceId, authUserId, ownerRoleId]);
      } catch (insertErr) {
        if (insertErr.code === '42703') {
          await conn.query(`
            ALTER TABLE workspace_members ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'ACTIVE';
            INSERT INTO workspace_members (workspace_id, auth_user_id, role_id, status)
            VALUES ($1, $2, $3, 'ACTIVE');
          `, [workspaceId, authUserId, ownerRoleId]);
        } else {
          throw insertErr;
        }
      }

      // 5. Log activity
      await conn.query(`
        INSERT INTO activity_logs (workspace_id, auth_user_id, action, entity_type, entity_id)
        VALUES ($1, $2, 'CREATE', 'WORKSPACE', $3) RETURNING id
      `, [workspaceId, authUserId, workspaceId]);

      await conn.query('COMMIT');

      const { rows: [created] } = await conn.query('SELECT * FROM workspaces WHERE id = $1', [workspaceId]);
      return created;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Update workspace (owner only) */
  async update(id, authUserId, { name, description }) {
    const result = await pool.query(`
      UPDATE workspaces SET name = COALESCE($1, name), description = COALESCE($2, description)
      WHERE id = $3 AND owner_auth_user_id = $4
    `, [name || null, description !== undefined ? description : null, id, authUserId]);
    return result.rowCount > 0;
  },

  /** Soft-delete workspace (owner only) */
  async delete(id, authUserId) {
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');
      
      const result = await conn.query(`
        UPDATE workspaces SET status = 'DELETED'
        WHERE id = $1 AND owner_auth_user_id = $2
      `, [id, authUserId]);
      
      if (result.rowCount > 0) {
        // Mark files as DELETED in database
        await conn.query(`
          UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
          WHERE workspace_id = $1
        `, [id]);

        // Hard delete folders of this workspace
        await conn.query(`
          DELETE FROM folders WHERE workspace_id = $1
        `, [id]);
      }
      
      await conn.query('COMMIT');
      return result.rowCount > 0;
    } catch (e) {
      await conn.query('ROLLBACK');
      throw e;
    } finally {
      conn.release();
    }
  },

  async setDeleteSecurityCode(id, authUserId, code, expiresAt) {
    await pool.query(`
      UPDATE workspaces 
      SET delete_security_code = $1, delete_security_code_expires_at = $2
      WHERE id = $3 AND owner_auth_user_id = $4
    `, [code, expiresAt, id, authUserId]);
  },

  async getDeleteSecurityCode(id, authUserId) {
    const { rows: [row] } = await pool.query(`
      SELECT delete_security_code, delete_security_code_expires_at
      FROM workspaces
      WHERE id = $1 AND owner_auth_user_id = $2
    `, [id, authUserId]);
    return row || null;
  },

  async clearDeleteSecurityCode(id, authUserId) {
    await pool.query(`
      UPDATE workspaces 
      SET delete_security_code = NULL, delete_security_code_expires_at = NULL
      WHERE id = $1 AND owner_auth_user_id = $2
    `, [id, authUserId]);
  },

  /** Get members of a workspace with live storage usage and group memberships */
  async getMembers(workspaceId) {
    const { rows: rows } = await pool.query(`
      SELECT wm.*, r.name AS role_name, r.description AS role_description,
             r.capabilities AS role_capabilities,
             (w.owner_auth_user_id = wm.auth_user_id) AS is_owner,
             COALESCE(
               (SELECT SUM(f.file_size) FROM files f
                WHERE f.workspace_id = $1 AND f.created_by_auth_user_id = wm.auth_user_id AND f.status = 'ACTIVE'),
               0
             )::bigint AS storage_used_bytes,
             COALESCE(
               (SELECT JSON_AGG(JSONB_BUILD_OBJECT(
                  'id', wg.id,
                  'name', wg.name,
                  'color', wg.color,
                  'role', wgm.role,
                  'storage_limit_bytes', wgm.storage_limit_bytes
                ))
                FROM workspace_group_members wgm
                JOIN workspace_groups wg ON wg.id = wgm.group_id
                WHERE wg.workspace_id = $1 AND wgm.auth_user_id = wm.auth_user_id),
               '[]'::json
             ) AS groups
      FROM workspace_members wm
      JOIN roles r ON r.id = wm.role_id
      JOIN workspaces w ON w.id = wm.workspace_id
      WHERE wm.workspace_id = $1
      ORDER BY wm.joined_at ASC
    `, [workspaceId]);
    return rows;
  },
};

import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const WorkspaceModel = {

  /** Get all workspaces where user is owner OR member */
  async getByUser(authUserId) {
    const [rows] = await pool.query(`
      SELECT DISTINCT w.*,
        (w.owner_auth_user_id = ?) AS is_owner,
        wm.role_id,
        r.name AS role_name
      FROM workspaces w
      LEFT JOIN workspace_members wm
        ON wm.workspace_id = w.id AND wm.auth_user_id = ?
      LEFT JOIN roles r ON r.id = wm.role_id
      WHERE w.owner_auth_user_id = ? OR wm.auth_user_id = ?
      ORDER BY w.created_at DESC
    `, [authUserId, authUserId, authUserId, authUserId]);
    return rows;
  },

  /** Get single workspace (with ownership/membership check) */
  async getById(id, authUserId) {
    const [[row]] = await pool.query(`
      SELECT w.*,
        (w.owner_auth_user_id = ?) AS is_owner
      FROM workspaces w
      WHERE w.id = ?
        AND (w.owner_auth_user_id = ? OR EXISTS (
          SELECT 1 FROM workspace_members wm
          WHERE wm.workspace_id = w.id AND wm.auth_user_id = ?
        ))
    `, [authUserId, id, authUserId, authUserId]);
    return row || null;
  },

  /** Create a new workspace and add owner as a member with an "Owner" role */
  async create({ name, description, authUserId }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const wsUuid = uuidv4();

      // 1. Create workspace
      const [wsResult] = await conn.query(`
        INSERT INTO workspaces (uuid, name, description, owner_auth_user_id)
        VALUES (?, ?, ?, ?)
      `, [wsUuid, name, description || null, authUserId]);
      const workspaceId = wsResult.insertId;

      // 2. Create a default "Owner" role for this workspace
      const [roleResult] = await conn.query(`
        INSERT INTO roles (workspace_id, name, description, is_default, created_by_auth_user_id)
        VALUES (?, 'Owner', 'Full workspace control', 0, ?)
      `, [workspaceId, authUserId]);
      const ownerRoleId = roleResult.insertId;

      // 3. Assign all permissions to Owner role
      await conn.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT ?, id FROM permissions
      `, [ownerRoleId]);

      // 4. Add owner as workspace member
      await conn.query(`
        INSERT INTO workspace_members (workspace_id, auth_user_id, role_id)
        VALUES (?, ?, ?)
      `, [workspaceId, authUserId, ownerRoleId]);

      // 5. Log activity
      await conn.query(`
        INSERT INTO activity_logs (workspace_id, auth_user_id, action, entity_type, entity_id)
        VALUES (?, ?, 'CREATE', 'WORKSPACE', ?)
      `, [workspaceId, authUserId, workspaceId]);

      await conn.commit();

      const [[created]] = await conn.query('SELECT * FROM workspaces WHERE id = ?', [workspaceId]);
      return created;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Update workspace (owner only) */
  async update(id, authUserId, { name, description }) {
    const [result] = await pool.query(`
      UPDATE workspaces SET name = COALESCE(?, name), description = COALESCE(?, description)
      WHERE id = ? AND owner_auth_user_id = ?
    `, [name || null, description !== undefined ? description : null, id, authUserId]);
    return result.affectedRows > 0;
  },

  /** Soft-delete workspace (owner only) */
  async delete(id, authUserId) {
    const [result] = await pool.query(`
      UPDATE workspaces SET status = 'DELETED'
      WHERE id = ? AND owner_auth_user_id = ?
    `, [id, authUserId]);
    return result.affectedRows > 0;
  },

  /** Get members of a workspace */
  async getMembers(workspaceId) {
    const [rows] = await pool.query(`
      SELECT wm.*, r.name AS role_name, r.description AS role_description
      FROM workspace_members wm
      JOIN roles r ON r.id = wm.role_id
      WHERE wm.workspace_id = ?
      ORDER BY wm.joined_at ASC
    `, [workspaceId]);
    return rows;
  },
};

import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export const DeviceModel = {
  /** Register a new device or update existing if name + workspace matches */
  async register({ workspaceId, authUserId, name, osType, totalStorageBytes, storagePath }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Check if device with this name already exists in the workspace
      const [existing] = await conn.query(`
        SELECT id, uuid FROM devices 
        WHERE workspace_id = ? AND device_name = ? AND status != 'DELETED'
      `, [workspaceId, name]);

      let deviceId;

      if (existing.length > 0) {
        deviceId = existing[0].id;
        // Update existing device
        await conn.query(`
          UPDATE devices 
          SET status = 'ONLINE', last_seen = CURRENT_TIMESTAMP, 
              os_type = COALESCE(?, os_type)
          WHERE id = ?
        `, [osType || 'WINDOWS', deviceId]);
        
        // Upsert storage
        await conn.query(`
          INSERT INTO device_storage (device_id, storage_path, total_space)
          VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE storage_path = VALUES(storage_path), total_space = VALUES(total_space)
        `, [deviceId, storagePath || 'C:\\MSPK Cloud', totalStorageBytes || 0]);

      } else {
        // Create new device
        const deviceUuid = uuidv4();
        const [result] = await conn.query(`
          INSERT INTO devices (uuid, workspace_id, auth_user_id, device_name, os_type, status)
          VALUES (?, ?, ?, ?, ?, 'ONLINE')
        `, [deviceUuid, workspaceId, authUserId, name, osType || 'WINDOWS']);
        
        deviceId = result.insertId;

        // Insert storage
        await conn.query(`
          INSERT INTO device_storage (device_id, storage_path, total_space)
          VALUES (?, ?, ?)
        `, [deviceId, storagePath || 'C:\\MSPK Cloud', totalStorageBytes || 0]);
      }

      await conn.commit();

      const [[device]] = await conn.query(`
        SELECT d.*, ds.total_space as total_storage_bytes, ds.storage_path
        FROM devices d
        LEFT JOIN device_storage ds ON ds.device_id = d.id
        WHERE d.id = ?
      `, [deviceId]);
      
      return device;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Get all active devices for a workspace */
  async getByWorkspace(workspaceId) {
    const [rows] = await pool.query(`
      SELECT d.*, ds.total_space as total_storage_bytes, ds.storage_path
      FROM devices d
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE d.workspace_id = ? AND d.status != 'DELETED'
      ORDER BY d.created_at DESC
    `, [workspaceId]);
    return rows;
  },

  /** Update device status (e.g., ONLINE, OFFLINE, MAINTENANCE) */
  async updateStatus(id, status) {
    const [result] = await pool.query(`
      UPDATE devices 
      SET status = ?, last_seen = IF(? = 'ONLINE', CURRENT_TIMESTAMP, last_seen)
      WHERE id = ?
    `, [status, status, id]);
    return result.affectedRows > 0;
  },

  /** Soft delete device */
  async delete(id, workspaceId) {
    const [result] = await pool.query(`
      UPDATE devices SET status = 'DELETED'
      WHERE id = ? AND workspace_id = ?
    `, [id, workspaceId]);
    return result.affectedRows > 0;
  }
};

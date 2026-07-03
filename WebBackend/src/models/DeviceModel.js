import pool from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

/** Generate a secure random device token */
function generateDeviceToken() {
  return 'dt_' + crypto.randomBytes(32).toString('hex');
}

export const DeviceModel = {
  /** Register a new device or update existing if name + workspace matches */
  async register({ workspaceId, authUserId, name, osType, totalStorageBytes, storagePath }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Check if device with this name already exists in the workspace
      const [existing] = await conn.query(`
        SELECT id, uuid, device_token FROM devices 
        WHERE workspace_id = ? AND device_name = ? AND status != 'DELETED'
      `, [workspaceId, name]);

      let deviceId;
      let deviceToken;

      if (existing.length > 0) {
        deviceId    = existing[0].id;
        deviceToken = existing[0].device_token;

        // If no token yet (legacy device), generate one now
        if (!deviceToken) {
          deviceToken = generateDeviceToken();
          await conn.query(`UPDATE devices SET device_token = ? WHERE id = ?`, [deviceToken, deviceId]);
        }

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
        deviceToken = generateDeviceToken();

        const [result] = await conn.query(`
          INSERT INTO devices (uuid, workspace_id, auth_user_id, device_name, os_type, status, device_token)
          VALUES (?, ?, ?, ?, ?, 'ONLINE', ?)
        `, [deviceUuid, workspaceId, authUserId, name, osType || 'WINDOWS', deviceToken]);
        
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
      
      // Attach the token to the returned object (only exposed on register/re-register)
      device.device_token = deviceToken;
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
      SELECT d.id, d.uuid, d.workspace_id, d.auth_user_id, d.device_name,
             d.os_type, d.status, d.last_seen, d.created_at, d.updated_at,
             ds.total_space as total_storage_bytes, ds.used_space, ds.free_space,
             ds.storage_path, ds.last_scan_at
      FROM devices d
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE d.workspace_id = ? AND d.status != 'DELETED'
      ORDER BY d.created_at DESC
    `, [workspaceId]);
    return rows;
  },

  /** Update device status (e.g., ONLINE, OFFLINE, DISCONNECTED) via user JWT */
  async updateStatus(id, status) {
    const [result] = await pool.query(`
      UPDATE devices 
      SET status = ?, last_seen = IF(? = 'ONLINE', CURRENT_TIMESTAMP, last_seen)
      WHERE id = ?
    `, [status, status, id]);
    return result.affectedRows > 0;
  },

  /** Heartbeat: called by Connector via device token auth — marks device ONLINE */
  async heartbeat(id) {
    const [result] = await pool.query(`
      UPDATE devices
      SET status = 'ONLINE', last_seen = CURRENT_TIMESTAMP
      WHERE id = ? AND status != 'DELETED'
    `, [id]);
    return result.affectedRows > 0;
  },

  /** Mark device OFFLINE (called when Connector disconnects) */
  async markOffline(id) {
    const [result] = await pool.query(`
      UPDATE devices SET status = 'OFFLINE' WHERE id = ? AND status != 'DELETED'
    `, [id]);
    return result.affectedRows > 0;
  },

  /** Find device by its secret token */
  async findByToken(token) {
    const [[device]] = await pool.query(`
      SELECT id, uuid, workspace_id, auth_user_id, device_name, status
      FROM devices
      WHERE device_token = ? AND status != 'DELETED'
      LIMIT 1
    `, [token]);
    return device || null;
  },

  /**
   * Update storage stats (called by Connector heartbeat / after a scan).
   * Writes to BOTH device_storage (detailed) AND the denormalised columns on
   * the devices table so the portal can join less.
   */
  async updateStorageStats(deviceId, { usedSpace, freeSpace, totalSpace, storagePath, lastScanAt }) {
    const freeCalc = freeSpace ?? (totalSpace - usedSpace);
    await Promise.all([
      pool.query(`
        INSERT INTO device_storage (device_id, storage_path, total_space, used_space, free_space, last_scan_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          storage_path = VALUES(storage_path),
          total_space  = VALUES(total_space),
          used_space   = VALUES(used_space),
          free_space   = VALUES(free_space),
          last_scan_at = VALUES(last_scan_at)
      `, [deviceId, storagePath || null, totalSpace || 0, usedSpace || 0, freeCalc || 0, lastScanAt || new Date()]),

      // Denormalised columns on devices for fast portal queries
      pool.query(`
        UPDATE devices
        SET storage_path        = COALESCE(?, storage_path),
            total_storage_bytes = COALESCE(?, total_storage_bytes),
            used_space          = COALESCE(?, used_space)
        WHERE id = ?
      `, [storagePath || null, totalSpace || null, usedSpace || null, deviceId]),
    ]);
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


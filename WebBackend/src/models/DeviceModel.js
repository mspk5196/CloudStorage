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
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');

      // Check if device with this name already exists in the workspace
      const { rows: existing } = await conn.query(`
        SELECT id, uuid, device_token FROM devices 
        WHERE workspace_id = $1 AND device_name = $2 AND status != 'DELETED'
      `, [workspaceId, name]);

      let deviceId;
      let deviceToken;
      let deviceUuid;

      if (existing.length > 0) {
        deviceId    = existing[0].id;
        deviceToken = existing[0].device_token;
        deviceUuid  = existing[0].uuid;

        // If no uuid yet (legacy device), generate one now
        if (!deviceUuid) {
          deviceUuid = uuidv4();
          await conn.query(`UPDATE devices SET uuid = $1 WHERE id = $2`, [deviceUuid, deviceId]);
        }

        // If no token yet (legacy device), generate one now
        if (!deviceToken) {
          deviceToken = generateDeviceToken();
          await conn.query(`UPDATE devices SET device_token = $1 WHERE id = $2`, [deviceToken, deviceId]);
        }

        // Update existing device
        await conn.query(`
          UPDATE devices 
          SET status = 'ONLINE', last_seen = CURRENT_TIMESTAMP, 
              os_type = COALESCE($1, os_type)
          WHERE id = $2
        `, [osType || 'WINDOWS', deviceId]);
        
        // Upsert storage
        await conn.query(`
          INSERT INTO device_storage (device_id, storage_path, total_space)
          VALUES ($1, $2, $3)
          ON CONFLICT (device_id) DO UPDATE SET storage_path = EXCLUDED.storage_path, total_space = EXCLUDED.total_space RETURNING id
        `, [deviceId, storagePath || 'C:\\MyStor', totalStorageBytes || 0]);

      } else {
        // Create new device
        deviceUuid = uuidv4();
        deviceToken = generateDeviceToken();

        const result = await conn.query(`
          INSERT INTO devices (uuid, workspace_id, auth_user_id, device_name, os_type, status, device_token)
          VALUES ($1, $2, $3, $4, $5, 'ONLINE', $6) RETURNING id
        `, [deviceUuid, workspaceId, authUserId, name, osType || 'WINDOWS', deviceToken]);
        
        deviceId = result.rows[0].id;

        // Insert storage
        await conn.query(`
          INSERT INTO device_storage (device_id, storage_path, total_space)
          VALUES ($1, $2, $3) RETURNING id
        `, [deviceId, storagePath || 'C:\\MyStor', totalStorageBytes || 0]);
      }

      await conn.query('COMMIT');

      const { rows: [device] } = await conn.query(`
        SELECT d.*, ds.total_space as total_storage_bytes, ds.storage_path
        FROM devices d
        LEFT JOIN device_storage ds ON ds.device_id = d.id
        WHERE d.id = $1
      `, [deviceId]);
      
      // Attach the token to the returned object (only exposed on register/re-register)
      device.device_token = deviceToken;
      return device;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  },

  /** Get all active devices for a workspace */
  async getByWorkspace(workspaceId) {
    const { rows: rows } = await pool.query(`
      SELECT d.id, d.uuid, d.workspace_id, d.auth_user_id, d.device_name,
             d.os_type,
             CASE 
               WHEN d.status = 'ONLINE' AND (d.last_seen IS NULL OR d.last_seen < NOW() - INTERVAL '90 seconds') THEN 'OFFLINE'
               ELSE d.status 
             END AS status,
             d.last_seen, d.created_at, d.updated_at,
             ds.total_space as total_storage_bytes, ds.used_space, ds.free_space,
             ds.storage_path, ds.last_scan_at
      FROM devices d
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE d.workspace_id = $1 AND d.status != 'DELETED'
      ORDER BY d.created_at DESC
    `, [workspaceId]);
    return rows;
  },

  /** Get all active devices across all workspaces user has access to */
  async getByUser(authUserId) {
    const { rows } = await pool.query(`
      SELECT d.id, d.uuid, d.workspace_id, d.auth_user_id, d.device_name,
             d.os_type,
             CASE 
               WHEN d.status = 'ONLINE' AND (d.last_seen IS NULL OR d.last_seen < NOW() - INTERVAL '90 seconds') THEN 'OFFLINE'
               ELSE d.status 
             END AS status,
             d.last_seen, d.created_at, d.updated_at,
             w.name as workspace_name,
             ds.total_space as total_storage_bytes, ds.used_space, ds.free_space,
             ds.storage_path, ds.last_scan_at
      FROM devices d
      JOIN workspaces w ON w.id = d.workspace_id
      LEFT JOIN device_storage ds ON ds.device_id = d.id
      WHERE (d.auth_user_id = $1 OR d.workspace_id IN (
        SELECT workspace_id FROM workspace_members WHERE auth_user_id = $1
      )) AND d.status != 'DELETED'
      ORDER BY d.created_at DESC
    `, [authUserId]);
    return rows;
  },

  /** Sweep offline devices: marks devices whose last heartbeat was > 90 seconds ago as OFFLINE */
  async sweepOfflineDevices() {
    const result = await pool.query(`
      UPDATE devices
      SET status = 'OFFLINE'
      WHERE status = 'ONLINE'
        AND (last_seen IS NULL OR last_seen < NOW() - INTERVAL '90 seconds')
    `);
    return result.rowCount;
  },

  /** Update device status (e.g., ONLINE, OFFLINE, DISCONNECTED) via user JWT */
  async updateStatus(id, status) {
    const result = await pool.query(`
      UPDATE devices 
      SET status = $1, last_seen = CASE WHEN $2 = 'ONLINE' THEN CURRENT_TIMESTAMP ELSE last_seen END
      WHERE id = $3
    `, [status, status, id]);
    return result.rowCount > 0;
  },

  /** Heartbeat: called by Connector via device token auth — marks device ONLINE */
  async heartbeat(id) {
    const result = await pool.query(`
      UPDATE devices
      SET status = 'ONLINE', last_seen = CURRENT_TIMESTAMP
      WHERE id = $1 AND status != 'DELETED'
    `, [id]);
    return result.rowCount > 0;
  },

  /** Mark device OFFLINE (called when Connector disconnects) */
  async markOffline(id) {
    const result = await pool.query(`
      UPDATE devices SET status = 'OFFLINE' WHERE id = $1 AND status != 'DELETED'
    `, [id]);
    return result.rowCount > 0;
  },

  /** Find device by its secret token */
  async findByToken(token) {
    const { rows: [device] } = await pool.query(`
      SELECT id, uuid, workspace_id, auth_user_id, device_name, status
      FROM devices
      WHERE device_token = $1 AND status != 'DELETED'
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
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (device_id) DO UPDATE SET
          storage_path = EXCLUDED.storage_path,
          total_space  = EXCLUDED.total_space,
          used_space   = EXCLUDED.used_space,
          free_space   = EXCLUDED.free_space,
          last_scan_at = EXCLUDED.last_scan_at RETURNING id
      `, [deviceId, storagePath || null, totalSpace || 0, usedSpace || 0, freeCalc || 0, lastScanAt || new Date()]),
    ]);
  },

  /** Soft delete device & cascade delete DB records for files and folders */
  async delete(id, workspaceId) {
    const conn = await pool.connect();
    try {
      await conn.query('BEGIN');

      const result = await conn.query(`
        UPDATE devices SET status = 'DELETED'
        WHERE id = $1 AND workspace_id = $2
      `, [id, workspaceId]);

      if (result.rowCount > 0) {
        // Soft-delete files belonging to this device
        await conn.query(`
          UPDATE files SET status = 'DELETED', deleted_at = CURRENT_TIMESTAMP
          WHERE device_id = $1
        `, [id]);

        // Delete folders belonging to this device
        await conn.query(`
          DELETE FROM folders WHERE device_id = $1
        `, [id]);
      }

      await conn.query('COMMIT');
      return result.rowCount > 0;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  }
};


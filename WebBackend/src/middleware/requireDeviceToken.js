import pool from '../config/db.js';

/**
 * requireDeviceToken middleware
 *
 * Reads the device secret token from: Authorization: Device <device_token>
 * The Connector stores this token on first registration and sends it with every
 * heartbeat/status request.
 *
 * On success: attaches device record to req.device and calls next()
 * On failure: 401
 */
export async function requireDeviceToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Device\s+(.+)$/i);

    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Missing device token. Expected: Authorization: Device <token>',
        code: 'MISSING_DEVICE_TOKEN',
      });
    }

    const token = match[1].trim();

    const { rows: [device] } = await pool.query(
      `SELECT d.id, d.uuid, d.workspace_id, d.auth_user_id, d.device_name, d.status,
              w.owner_auth_user_id, w.status AS workspace_status
       FROM devices d
       JOIN workspaces w ON w.id = d.workspace_id
       WHERE d.device_token = $1 AND d.status != 'DELETED'
       LIMIT 1`,
      [token]
    );

    if (!device) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or revoked device token',
        code: 'INVALID_DEVICE_TOKEN',
      });
    }

    if (device.workspace_status === 'DELETED' || String(device.owner_auth_user_id) !== String(device.auth_user_id)) {
      return res.status(403).json({
        success: false,
        message: 'Workspace ownership has changed. Only the current workspace owner can run a local connector.',
        code: 'OWNERSHIP_CHANGED',
      });
    }

    req.device = device;
    return next();
  } catch (err) {
    console.error('Device token middleware error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during device authentication',
    });
  }
}

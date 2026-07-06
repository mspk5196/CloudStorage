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
      `SELECT id, uuid, workspace_id, auth_user_id, device_name, status
       FROM devices
       WHERE device_token = $1 AND status != 'DELETED'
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

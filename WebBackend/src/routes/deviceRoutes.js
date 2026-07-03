import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';

const router = express.Router();

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId
      || u.auth_user_id
      || u.id
      || u.user_id
      || u.sub
      || u.user?.id
      || u.user?.userId
      || u.user?.sub;
}

/**
 * Helper to verify user has access to the workspace.
 */
async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) throw new Error('Not authorized to access this workspace');
  return ws;
}

// ---------------------------------------------------------------------------
// User-authenticated routes
// ---------------------------------------------------------------------------

/**
 * POST /api/devices/register
 * Register a new device. The Connector calls this after user login.
 * Returns `device_token` in the response — Connector stores this for future heartbeats.
 */
router.post('/register', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { workspaceId, name, totalStorageBytes, osType, storagePath } = req.body;

    if (!workspaceId || !name) {
      return res.status(400).json({ success: false, message: 'workspaceId and name are required' });
    }

    await verifyWorkspaceAccess(workspaceId, authUserId);

    const device = await DeviceModel.register({
      workspaceId,
      authUserId,
      name: name.trim(),
      osType: osType || 'WINDOWS',
      totalStorageBytes,
      storagePath: storagePath || 'C:\\MSPK Cloud',
    });

    // device_token is returned here (and only here) so the Connector can persist it
    return res.status(201).json({ 
      success: true, 
      data: device, 
      message: 'Device registered successfully' 
    });
  } catch (err) {
    console.error('Device registration error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({ 
      success: false, 
      message: err.message || 'Failed to register device' 
    });
  }
});

/**
 * GET /api/devices/workspace/:workspaceId
 * Get all devices for a workspace.
 */
router.get('/workspace/:workspaceId', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
    return res.json({ success: true, data: devices });
  } catch (err) {
    console.error('Get devices error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({ 
      success: false, 
      message: err.message || 'Failed to fetch devices' 
    });
  }
});

/**
 * PATCH /api/devices/:id/status
 * Update device status via user JWT (e.g. manual override from portal).
 */
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });

    const updated = await DeviceModel.updateStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ success: false, message: 'Device not found' });
    
    return res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    console.error('Update device status error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update status' });
  }
});

/**
 * DELETE /api/devices/:id
 * Unlink/remove a device (user must own the workspace).
 */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { workspaceId } = req.body;
    if (!workspaceId) return res.status(400).json({ success: false, message: 'workspaceId is required' });

    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(workspaceId, authUserId);

    const deleted = await DeviceModel.delete(req.params.id, workspaceId);
    if (!deleted) return res.status(404).json({ success: false, message: 'Device not found' });

    return res.json({ success: true, message: 'Device removed' });
  } catch (err) {
    console.error('Delete device error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({ 
      success: false, 
      message: err.message || 'Failed to delete device' 
    });
  }
});

// ---------------------------------------------------------------------------
// Device-token-authenticated routes (used by the Connector application)
// ---------------------------------------------------------------------------

/**
 * POST /api/devices/heartbeat
 * Called by the Connector every 30s to report ONLINE status.
 * Uses device token auth (Authorization: Device <token>), no user JWT needed.
 */
router.post('/heartbeat', requireDeviceToken, async (req, res) => {
  try {
    await DeviceModel.heartbeat(req.device.id);
    return res.json({ 
      success: true, 
      message: 'Heartbeat received',
      deviceId: req.device.id,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Heartbeat error:', err);
    return res.status(500).json({ success: false, message: 'Failed to process heartbeat' });
  }
});

/**
 * POST /api/devices/disconnect
 * Called by the Connector on graceful shutdown to mark itself OFFLINE immediately.
 */
router.post('/disconnect', requireDeviceToken, async (req, res) => {
  try {
    await DeviceModel.markOffline(req.device.id);
    return res.json({ success: true, message: 'Device marked offline' });
  } catch (err) {
    console.error('Disconnect error:', err);
    return res.status(500).json({ success: false, message: 'Failed to mark device offline' });
  }
});

/**
 * PATCH /api/devices/storage-stats
 * Connector reports current storage stats after scanning.
 */
router.patch('/storage-stats', requireDeviceToken, async (req, res) => {
  try {
    const {
      usedSpace, freeSpace, totalSpace,
      // New fields from Go Connector
      totalStorageBytes, storagePath,
    } = req.body;

    await DeviceModel.updateStorageStats(req.device.id, {
      storagePath: storagePath || null,
      totalSpace:  totalStorageBytes || totalSpace || 0,
      usedSpace:   usedSpace  || 0,
      freeSpace:   freeSpace  || 0,
    });
    return res.json({ success: true, message: 'Storage stats updated' });
  } catch (err) {
    console.error('Storage stats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update storage stats' });
  }
});

export default router;

import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';

const router = express.Router();

router.use(requireAuth);

function getAuthUserId(req) {
  return req.user?.auth_user_id || req.user?.id || req.user?.user_id || req.user?.sub;
}

/**
 * Helper to verify user has access to the workspace.
 * Currently checks if user is Owner or Member.
 */
async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) throw new Error('Not authorized to access this workspace');
  return ws;
}

/**
 * POST /api/devices/register
 * Register a new device. The connector will call this.
 */
router.post('/register', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { workspaceId, name, totalStorageBytes } = req.body;

    if (!workspaceId || !name) {
      return res.status(400).json({ success: false, message: 'workspaceId and name are required' });
    }

    // Verify user can add devices to this workspace
    await verifyWorkspaceAccess(workspaceId, authUserId);

    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const device = await DeviceModel.register({
      workspaceId,
      authUserId,
      name: name.trim(),
      osType: req.body.osType || 'WINDOWS',
      totalStorageBytes,
      storagePath: req.body.storagePath || 'C:\\MSPK Cloud'
    });

    return res.status(201).json({ success: true, data: device, message: 'Device registered successfully' });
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
router.get('/workspace/:workspaceId', async (req, res) => {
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
 * Update device status (e.g., Connector calling home/ping)
 */
router.patch('/:id/status', async (req, res) => {
  try {
    // For now, any authenticated user can ping status if they have access.
    // In the future, this might require a specific DEVICE token.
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
 * Unlink/remove a device
 */
router.delete('/:id', async (req, res) => {
  try {
    const { workspaceId } = req.body; // Needs to be provided to verify ownership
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

export default router;

import pool from '../config/db.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';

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

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) throw new Error('Not authorized to access this workspace');
  return ws;
}

export const registerDevice = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { workspaceId, name, totalStorageBytes, osType, storagePath } = req.body;

    if (!workspaceId || !name) {
      return res.status(400).json({ success: false, message: 'workspaceId and name are required' });
    }

    const ws = await verifyWorkspaceAccess(workspaceId, authUserId);
    if (!ws.is_owner) {
      return res.status(403).json({
        success: false,
        message: 'Only the workspace owner can configure a local storage connector.',
      });
    }

    const device = await DeviceModel.register({
      workspaceId,
      authUserId,
      name: name.trim(),
      osType: osType || 'WINDOWS',
      totalStorageBytes,
      storagePath: storagePath || 'C:\\MyStor',
    });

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
};

async function hasWorkspaceOrSharedAccess(workspaceId, authUserId, userEmail) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (ws) return true;
  const uid = authUserId ? String(authUserId) : '';
  const email = userEmail ? String(userEmail).toLowerCase().trim() : '';
  const { rows } = await pool.query(`
    SELECT 1 FROM folder_acl
    WHERE workspace_id = $1 AND access_level <> 'DENY'
      AND (auth_user_id = $2 OR ($3 <> '' AND LOWER(email) = $3))
    UNION ALL
    SELECT 1 FROM file_acl
    WHERE workspace_id = $1 AND access_level <> 'DENY'
      AND (auth_user_id = $2 OR ($3 <> '' AND LOWER(email) = $3))
    UNION ALL
    SELECT 1 FROM workspace_group_acl wga
    JOIN workspace_group_members wgm ON wgm.group_id = wga.group_id
    WHERE wga.workspace_id = $1 AND wgm.auth_user_id = $2
      AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
    LIMIT 1
  `, [workspaceId, uid, email]);
  return rows.length > 0;
}

export const getWorkspaceDevices = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const userEmail = req.user?.email || req.user?.user?.email || '';
    let devices;
    if (req.params.workspaceId === 'all') {
      devices = await DeviceModel.getByUser(authUserId);
    } else {
      const allowed = await hasWorkspaceOrSharedAccess(req.params.workspaceId, authUserId, userEmail);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'Not authorized to access this workspace' });
      }
      devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
    }
    return res.json({ success: true, data: devices });
  } catch (err) {
    console.error('Get devices error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({ 
      success: false, 
      message: err.message || 'Failed to fetch devices' 
    });
  }
};

export const updateDeviceStatus = async (req, res) => {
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
};

export const deleteDevice = async (req, res) => {
  try {
    const { workspaceId } = req.body;
    if (!workspaceId) return res.status(400).json({ success: false, message: 'workspaceId is required' });

    const authUserId = getAuthUserId(req);
    const ws = await verifyWorkspaceAccess(workspaceId, authUserId);
    if (!ws.is_owner) {
      return res.status(403).json({
        success: false,
        message: 'Only the workspace owner can configure a local storage connector.',
      });
    }

    const deviceId = parseInt(req.params.id);

    // Queue WIPE_DEVICE task for connector to wipe physical storage on disk
    try {
      await TaskModel.create({
        deviceId: deviceId,
        action: 'WIPE_DEVICE',
        payload: {}
      });
    } catch (taskErr) {
      console.error('Failed to queue WIPE_DEVICE task:', taskErr);
    }

    const deleted = await DeviceModel.delete(deviceId, workspaceId);
    if (!deleted) return res.status(404).json({ success: false, message: 'Device not found' });

    return res.json({ success: true, message: 'Device removed and wipe task queued' });
  } catch (err) {
    console.error('Delete device error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({ 
      success: false, 
      message: err.message || 'Failed to delete device' 
    });
  }
};

export const heartbeat = async (req, res) => {
  try {
    await DeviceModel.heartbeat(req.device.id);
    return res.json({ 
      success: true, 
      message: 'Heartbeat received',
      deviceId: req.device.id,
      deviceUuid: req.device.uuid,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Heartbeat error:', err);
    return res.status(500).json({ success: false, message: 'Failed to process heartbeat' });
  }
};

export const disconnect = async (req, res) => {
  try {
    await DeviceModel.markOffline(req.device.id);
    return res.json({ success: true, message: 'Device marked offline' });
  } catch (err) {
    console.error('Disconnect error:', err);
    return res.status(500).json({ success: false, message: 'Failed to mark device offline' });
  }
};

export const updateStorageStats = async (req, res) => {
  try {
    const {
      usedSpace, freeSpace, totalSpace,
      totalStorageBytes, storagePath,
    } = req.body;

    const total = Number(totalStorageBytes || totalSpace || 0);
    const used  = Number(usedSpace || 0);
    const free  = (freeSpace !== undefined && freeSpace !== null) ? Number(freeSpace) : Math.max(0, total - used);

    await DeviceModel.updateStorageStats(req.device.id, {
      storagePath: storagePath || null,
      totalSpace:  total,
      usedSpace:   used,
      freeSpace:   free,
    });
    return res.json({ success: true, message: 'Storage stats updated' });
  } catch (err) {
    console.error('Storage stats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update storage stats' });
  }
};

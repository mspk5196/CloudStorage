import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { ACLModel } from '../models/ACLModel.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
}

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  // Strict authorization is delegated to ACLModel.checkInheritedAccess
  const ws = await WorkspaceModel.checkExists(workspaceId);
  if (!ws) throw Object.assign(new Error('Workspace not found'), { status: 404 });
  return ws;
}

/**
 * GET /api/workspaces/:workspaceId/folders
 * List all folders in a workspace (flat — client builds tree).
 */
router.get('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    // Strict membership check for listing all folders
    const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
    if (!ws) return res.status(403).json({ success: false, message: 'Workspace not found or access denied' });
    const folders = await FolderModel.getByWorkspace(req.params.workspaceId);
    return res.json({ success: true, data: folders });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/workspaces/:workspaceId/folders
 * Create a folder. Body: { name, parentFolderId?, deviceId? }
 */
router.post('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { name, parentFolderId, deviceId } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Folder name is required' });

    // Enforce ACL on parent folder (or workspace root if null)
    const userEmail = getUserEmail(req);
    if (parentFolderId) {
      const hasAccess = await ACLModel.checkInheritedAccess(parentFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });
    } else {
      // At root level, fallback to workspace level check
      const hasAccess = await ACLModel.checkInheritedAccess(null, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required at root' });
    }

    let resolvedDeviceId = deviceId;

    if (!resolvedDeviceId) {
      if (parentFolderId) {
        const parent = await FolderModel.getById(parentFolderId, req.params.workspaceId);
        if (parent) resolvedDeviceId = parent.device_id;
      } else {
        const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
        if (devices.length > 0) resolvedDeviceId = devices[0].id;
      }
    }

    const folder = await FolderModel.create({
      workspaceId:    req.params.workspaceId,
      deviceId:       resolvedDeviceId || null,
      parentFolderId: parentFolderId || null,
      name,
      createdBy:      authUserId,
    });

    if (folder.device_id) {
      const relPath = await FolderModel.getRelativePath(folder.id);
      await TaskModel.create({
        deviceId: folder.device_id,
        action: 'CREATE_FOLDER',
        payload: { path: relPath }
      });
    }

    return res.status(201).json({ success: true, data: folder });
  } catch (err) {
    console.error('[Folders] Create error:', err);
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

/**
 * PATCH /api/workspaces/:workspaceId/folders/:folderId
 * Rename a folder. Body: { name }
 */
router.patch('/:folderId', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    // Enforce ACL
    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'name is required' });
    const ok = await FolderModel.rename(req.params.folderId, req.params.workspaceId, name);
    if (!ok) return res.status(404).json({ success: false, message: 'Folder not found' });
    return res.json({ success: true, message: 'Folder renamed' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/folders/:folderId
 * Delete a folder (cascades to subfolders and files).
 */
router.delete('/:folderId', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    // Enforce ACL
    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'FULL');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: FULL access required' });

    const folder = await FolderModel.getById(req.params.folderId, req.params.workspaceId);
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });
    const relPath = await FolderModel.getRelativePath(folder.id);

    const ok = await FolderModel.delete(req.params.folderId, req.params.workspaceId);
    if (!ok) return res.status(404).json({ success: false, message: 'Folder not found' });

    if (folder.device_id) {
      await TaskModel.create({
        deviceId: folder.device_id,
        action: 'DELETE_FOLDER',
        payload: { path: relPath }
      });
    }

    return res.json({ success: true, message: 'Folder deleted' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

export default router;

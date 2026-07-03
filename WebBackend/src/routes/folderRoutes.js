import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { FolderModel } from '../models/FolderModel.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) throw Object.assign(new Error('Workspace not found or access denied'), { status: 403 });
  return ws;
}

/**
 * GET /api/workspaces/:workspaceId/folders
 * List all folders in a workspace (flat — client builds tree).
 */
router.get('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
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

    const folder = await FolderModel.create({
      workspaceId:    req.params.workspaceId,
      deviceId:       deviceId       || null,
      parentFolderId: parentFolderId || null,
      name,
      createdBy:      authUserId,
    });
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
    const ws = await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    // Only owner or members with WRITE can rename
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
    const ok = await FolderModel.delete(req.params.folderId, req.params.workspaceId);
    if (!ok) return res.status(404).json({ success: false, message: 'Folder not found' });
    return res.json({ success: true, message: 'Folder deleted' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

export default router;

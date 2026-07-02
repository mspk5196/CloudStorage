import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import { FileModel } from '../models/FileModel.js';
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

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) throw new Error('Not authorized to access this workspace');
  return ws;
}

// ---------------------------------------------------------------------------
// User-authenticated file browser routes
// ---------------------------------------------------------------------------

/**
 * GET /api/files/workspace/:workspaceId
 * List files in a workspace, optionally filtered by folderId.
 * Query params: ?folderId=<id>&limit=100&offset=0
 */
router.get('/workspace/:workspaceId', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { folderId, limit = 100, offset = 0 } = req.query;

    const files = await FileModel.getByWorkspace(req.params.workspaceId, {
      folderId: folderId ? parseInt(folderId) : null,
      limit:    parseInt(limit),
      offset:   parseInt(offset),
    });

    return res.json({ success: true, data: files, count: files.length });
  } catch (err) {
    console.error('Get files error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({
      success: false,
      message: err.message || 'Failed to fetch files',
    });
  }
});

/**
 * GET /api/files/:fileId
 * Get a single file record (metadata only — actual download is Phase 4).
 */
router.get('/:fileId', requireAuth, async (req, res) => {
  try {
    const authUserId  = getAuthUserId(req);
    const { workspaceId } = req.query;

    if (!workspaceId) {
      return res.status(400).json({ success: false, message: 'workspaceId query param required' });
    }

    await verifyWorkspaceAccess(workspaceId, authUserId);

    const file = await FileModel.getById(req.params.fileId, workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    return res.json({ success: true, data: file });
  } catch (err) {
    console.error('Get file error:', err);
    return res.status(err.message.includes('authorized') ? 403 : 500).json({
      success: false,
      message: err.message || 'Failed to fetch file',
    });
  }
});

// ---------------------------------------------------------------------------
// Device-token-authenticated indexing routes (called by Connector)
// ---------------------------------------------------------------------------

/**
 * POST /api/files/index
 * Connector sends a batch of file metadata after scanning the storage directory.
 * Body: { workspaceId, files: [{ fileName, fileExtension, mimeType, fileSize,
 *           fileHash, relativePath, lastModifiedAt }] }
 */
router.post('/index', requireDeviceToken, async (req, res) => {
  try {
    const { workspaceId, files } = req.body;

    if (!workspaceId) {
      return res.status(400).json({ success: false, message: 'workspaceId is required' });
    }
    if (!Array.isArray(files)) {
      return res.status(400).json({ success: false, message: 'files must be an array' });
    }

    const deviceId = req.device.id;

    // Enrich files with the device's auth user id as creator
    const enriched = files.map(f => ({
      ...f,
      createdByAuthUserId: req.device.auth_user_id,
    }));

    const result = await FileModel.upsertBatch(workspaceId, deviceId, enriched);

    // Reconcile: mark files that weren't in this batch as deleted
    const reportedPaths = files.map(f => f.relativePath).filter(Boolean);
    await FileModel.markMissingAsDeleted(deviceId, reportedPaths);

    return res.json({
      success: true,
      message: 'Files indexed successfully',
      data: result,
    });
  } catch (err) {
    console.error('File index error:', err);
    return res.status(500).json({ success: false, message: 'Failed to index files' });
  }
});

export default router;

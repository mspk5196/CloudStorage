import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';

const router = express.Router();

const upload = multer({ dest: path.join(os.tmpdir(), 'cloudstorage_uploads') });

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
 * POST /api/files/workspace/:workspaceId/upload
 * Upload a file from browser.
 */
router.post('/workspace/:workspaceId/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    let { folderId, deviceId } = req.body;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'file is required' });
    }

    if (!deviceId) {
      if (folderId && folderId !== 'null') {
        const parent = await FolderModel.getById(folderId, req.params.workspaceId);
        if (parent) deviceId = parent.device_id;
      }
      if (!deviceId) {
        const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
        if (devices.length > 0) deviceId = devices[0].id;
      }
    }

    if (!deviceId) {
      return res.status(400).json({ success: false, message: 'No active device found for this workspace' });
    }

    // Determine target path
    let relPath = req.file.originalname;
    if (folderId && folderId !== 'null') {
      const folderPath = await FolderModel.getRelativePath(folderId);
      relPath = `${folderPath}/${req.file.originalname}`;
    }

    // Queue task for connector to download this file
    await TaskModel.create({
      deviceId: parseInt(deviceId),
      action: 'DOWNLOAD_FILE',
      payload: { 
        tempPath: req.file.path, 
        targetPath: relPath, 
        size: req.file.size 
      }
    });

    return res.json({ success: true, message: 'Upload queued' });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ success: false, message: 'Failed to queue upload' });
  }
});

/**
 * GET /api/files/workspace/:workspaceId/:fileId/download
 * Download a file. We queue an UPLOAD_FILE task and wait for the file to arrive in temp.
 */
router.get('/workspace/:workspaceId/:fileId/download', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const tempPath = path.join(os.tmpdir(), `cloudstorage_dl_${Date.now()}_${file.id}`);

    const taskId = await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { 
        sourcePath: file.relative_path,
        tempPath: tempPath 
      }
    });

    // Wait for the file to be uploaded by the device (long polling)
    let attempts = 0;
    const interval = setInterval(() => {
      if (fs.existsSync(tempPath)) {
        clearInterval(interval);
        res.download(tempPath, file.file_name, (err) => {
          if (!err) fs.unlink(tempPath, () => {});
        });
      } else {
        attempts++;
        if (attempts > 60) { // 30s timeout
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('Download wait error:', err);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to initiate download' });
  }
});

/**
 * DELETE /api/files/workspace/:workspaceId/:fileId
 * Delete a file.
 */
router.delete('/workspace/:workspaceId/:fileId', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    // Mark as deleted in DB
    await FileModel.markMissingAsDeleted(file.device_id, []); // Or specific delete query

    // Queue task to physically delete
    await TaskModel.create({
      deviceId: file.device_id,
      action: 'DELETE_FILE',
      payload: { path: file.relative_path }
    });

    return res.json({ success: true, message: 'Delete queued' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to queue delete' });
  }
});

/**
 * PATCH /api/files/workspace/:workspaceId/:fileId
 * Rename a file.
 */
router.patch('/workspace/:workspaceId/:fileId', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'name is required' });

    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    // Queue task to physically rename
    await TaskModel.create({
      deviceId: file.device_id,
      action: 'RENAME_FILE',
      payload: { 
        oldPath: file.relative_path,
        newName: name
      }
    });

    return res.json({ success: true, message: 'Rename queued' });
  } catch (err) {
    console.error('Rename file error:', err);
    try {
      fs.writeFileSync('C:\\Users\\prane\\.gemini\\antigravity-ide\\brain\\e15f8dd7-5a98-46f5-afb5-83a464603b96\\scratch\\error.log', err.stack || err.message || String(err));
    } catch (e) {}
    return res.status(500).json({ success: false, message: 'Failed to queue rename' });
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

import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { ACLModel } from '../models/ACLModel.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import authclient from '@mspkapps/auth-client';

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
      folderId: (folderId && folderId !== 'null' && folderId !== 'root') ? parseInt(folderId) : null,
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
 * Upload files from browser (up to 50).
 */
router.post('/workspace/:workspaceId/upload', requireAuth, upload.array('files', 50), async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    let { folderId, deviceId } = req.body;
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'files are required' });
    }

    // Enforce ACL on target folder
    const targetFolderId = (folderId && folderId !== 'null' && folderId !== 'root') ? parseInt(folderId) : null;
    const hasAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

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

    let folderPath = '';
    if (targetFolderId) {
      folderPath = await FolderModel.getRelativePath(targetFolderId);
    }

    const fileRecords = [];
    
    for (const file of req.files) {
      let relPath = file.originalname;
      if (targetFolderId) {
        relPath = `${folderPath}/${file.originalname}`;
      }

      const fileExt = path.extname(file.originalname) || null;
      fileRecords.push({
        fileName: file.originalname,
        fileExtension: fileExt,
        mimeType: file.mimetype || 'application/octet-stream',
        fileSize: file.size,
        fileHash: null,
        relativePath: relPath,
        folderId: targetFolderId,
        lastModifiedAt: new Date().toISOString(),
        createdByAuthUserId: authUserId,
      });
      
      // Queue task for connector to download this file to the device
      await TaskModel.create({
        deviceId: parseInt(deviceId),
        action: 'DOWNLOAD_FILE',
        payload: { 
          tempPath: file.path, 
          targetPath: relPath, 
          size: file.size 
        }
      });
    }

    // Optimistically insert the file records
    await FileModel.upsertBatch(req.params.workspaceId, parseInt(deviceId), fileRecords);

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

    // Enforce ACL
    const hasAccess = await ACLModel.checkInheritedAccess(file.folder_id || null, req.params.workspaceId, authUserId, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required' });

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

    // Enforce ACL
    const hasAccess = await ACLModel.checkInheritedAccess(file.folder_id || null, req.params.workspaceId, authUserId, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    // Mark as deleted in DB
    await FileModel.deleteById(file.id, req.params.workspaceId);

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
 * GET /api/files/shared
 * Get all files explicitly shared with the current user.
 */
router.get('/shared', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    // Find files where authUserId has access in file_acl
    const files = await FileModel.getSharedFiles(authUserId);
    return res.json({ success: true, data: files });
  } catch (err) {
    console.error('Get shared files error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch shared files' });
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

/**
 * GET /api/files/workspace/:workspaceId/:fileId/acl
 */
router.get('/workspace/:workspaceId/:fileId/acl', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    // Check if user has FULL access or is owner to view ACLs
    const hasAccess = await ACLModel.checkFileInheritedAccess(req.params.fileId, null, req.params.workspaceId, authUserId, 'FULL');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Requires FULL access' });

    const acl = await ACLModel.getForFile(req.params.fileId);
    return res.json({ success: true, data: acl });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch file ACL' });
  }
});

/**
 * POST /api/files/workspace/:workspaceId/:fileId/acl
 */
router.post('/workspace/:workspaceId/:fileId/acl', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    // Require FULL access to grant access
    const hasAccess = await ACLModel.checkFileInheritedAccess(req.params.fileId, null, req.params.workspaceId, authUserId, 'FULL');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Requires FULL access' });

    const { targetAuthUserId, accessLevel } = req.body;
    if (!targetAuthUserId || !accessLevel) {
      return res.status(400).json({ success: false, message: 'targetAuthUserId and accessLevel required' });
    }

    if (accessLevel === 'REVOKE') {
      await ACLModel.revokeFileAccess(req.params.fileId, targetAuthUserId);
    } else {
      await ACLModel.setFileAccess(req.params.fileId, req.params.workspaceId, targetAuthUserId, accessLevel);
      
      // Attempt to send email notification
      try {
        const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
        // We assume targetAuthUserId is an email for now, or we can look it up.
        // Usually targetAuthUserId is passed as the email or UUID.
        // We'll send it directly to targetAuthUserId assuming it's an email format,
        // or just ignore error if it's not.
        if (targetAuthUserId.includes('@')) {
           await authclient.sendMail({
             to: targetAuthUserId,
             subject: `You've been granted ${accessLevel} access to a file`,
             html: `<p>You have been given <strong>${accessLevel}</strong> access to the file <strong>${file?.file_name}</strong> in workspace <strong>${ws.name}</strong>.</p>
                    <p>Log in to view your shared files.</p>`,
             fromName: 'Cloud Storage'
           });
        }
      } catch (mailErr) {
        console.error('Failed to send ACL mail:', mailErr);
      }
    }

    return res.json({ success: true, message: 'File ACL updated' });
  } catch (err) {
    console.error('File ACL error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update file ACL' });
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
    const filesArray = Array.isArray(files) ? files : [];
    if (!files && files !== null && files !== undefined && typeof files !== 'object') {
       // if we really wanted to throw on non-array we could, but empty array is safer
    }

    const deviceId = req.device.id;

    // Enrich files with the device's auth user id as creator
    const enriched = filesArray.map(f => ({
      ...f,
      createdByAuthUserId: req.device.auth_user_id,
    }));

    const result = await FileModel.upsertBatch(workspaceId, deviceId, enriched);

    // Reconcile: mark files that weren't in this batch as deleted
    const reportedPaths = filesArray.map(f => f.relativePath).filter(Boolean);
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

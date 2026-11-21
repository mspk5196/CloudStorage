import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import * as fileController from '../controllers/fileController.js';
import multer from 'multer';
import path from 'path';
import os from 'os';
import fs from 'fs';

const router = express.Router();

const uploadDir = path.join(os.tmpdir(), 'cloudstorage_uploads');
if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (_) {}
}

const maxUploadSizeGb = parseFloat(process.env.MAX_UPLOAD_SIZE_GB || '5');
const maxUploadSizeBytes = Math.round(maxUploadSizeGb * 1024 * 1024 * 1024);

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: maxUploadSizeBytes, // Configurable via MAX_UPLOAD_SIZE_GB (default 5GB)
    files: 50
  }
});

const handleUploadMiddleware = (req, res, next) => {
  upload.array('files', 50)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: `File size exceeds the allowed limit of ${maxUploadSizeGb} GB per file.`
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload error'
      });
    }
    next();
  });
};

// ─── User-authenticated file browser routes ─────────────────────────────────
router.get('/workspace/:workspaceId', requireAuth, fileController.getFiles);
router.post('/workspace/:workspaceId/upload', requireAuth, handleUploadMiddleware, fileController.uploadFiles);

// ─── Search ──────────────────────────────────────────────────────────────────
router.get('/workspace/:workspaceId/search', requireAuth, fileController.searchFiles);

// ─── Trash / Restore ─────────────────────────────────────────────────────────
// NOTE: these must be registered BEFORE the '/:fileId' wildcard routes below.
router.get('/workspace/:workspaceId/trash', requireAuth, fileController.getTrash);
router.post('/workspace/:workspaceId/trash/empty', requireAuth, fileController.emptyTrash);
router.post('/workspace/:workspaceId/trash/files/:fileId/restore', requireAuth, fileController.restoreFile);
router.delete('/workspace/:workspaceId/trash/files/:fileId', requireAuth, fileController.purgeFile);
router.post('/workspace/:workspaceId/trash/folders/:folderId/restore', requireAuth, fileController.restoreFolder);
router.delete('/workspace/:workspaceId/trash/folders/:folderId', requireAuth, fileController.purgeFolder);

router.get('/workspace/:workspaceId/:fileId/download', requireAuth, fileController.downloadFile);
router.delete('/workspace/:workspaceId/:fileId', requireAuth, fileController.deleteFile);
router.patch('/workspace/:workspaceId/:fileId', requireAuth, fileController.renameFile);
router.get('/shared', requireAuth, fileController.getSharedFiles);
router.post('/workspace/:workspaceId/:fileId/move', requireAuth, fileController.moveFile);
router.post('/workspace/:workspaceId/:fileId/copy', requireAuth, fileController.copyFile);
router.get('/workspace/:workspaceId/:fileId/acl', requireAuth, fileController.getFileAcl);
router.post('/workspace/:workspaceId/:fileId/acl', requireAuth, fileController.setFileAcl);

// ─── Device-token-authenticated indexing routes (called by Connector) ────────
router.post('/index', requireDeviceToken, fileController.indexFiles);

export default router;

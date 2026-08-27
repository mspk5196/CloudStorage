import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import * as fileController from '../controllers/fileController.js';
import multer from 'multer';
import path from 'path';
import os from 'os';

const router = express.Router();
const upload = multer({ dest: path.join(os.tmpdir(), 'cloudstorage_uploads') });

// ─── User-authenticated file browser routes ─────────────────────────────────
router.get('/workspace/:workspaceId', requireAuth, fileController.getFiles);
router.post('/workspace/:workspaceId/upload', requireAuth, upload.array('files', 50), fileController.uploadFiles);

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
router.post('/workspace/:workspaceId/upload', requireAuth, upload.array('files', 50), fileController.uploadFiles);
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

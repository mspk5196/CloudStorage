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

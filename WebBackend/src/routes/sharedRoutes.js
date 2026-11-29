import express from 'express';
import { sharedLimiter } from '../middleware/rateLimiters.js';
import * as sharedController from '../controllers/sharedController.js';

const router = express.Router();
router.use(sharedLimiter);

router.get('/:type/:linkShareId/meta', sharedController.getSharedMeta);
router.get('/file/:linkShareId', sharedController.getSharedFile);
router.get('/file/:linkShareId/download', sharedController.downloadSharedFile);
router.get('/folder/:linkShareId', sharedController.getSharedFolder);
router.get('/folder/:linkShareId/children', sharedController.getSharedFolderChildren);
router.get('/folder/:linkShareId/download/:fileId', sharedController.downloadSharedFolderFile);
router.post('/folder/:linkShareId/download-batch', express.json(), sharedController.downloadSharedFolderBatch);

export default router;

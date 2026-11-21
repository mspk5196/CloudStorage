import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as folderController from '../controllers/folderController.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

router.get('/', folderController.getFolders);
router.get('/download-batch', folderController.downloadBatch);
router.post('/download-batch', folderController.downloadBatch);
router.post('/', folderController.createFolder);
router.get('/:folderId/download', folderController.downloadFolder);
router.patch('/:folderId', folderController.renameFolder);
router.delete('/:folderId', folderController.deleteFolder);
router.post('/:folderId/move', folderController.moveFolder);
router.post('/:folderId/copy', folderController.copyFolder);

export default router;

import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as folderController from '../controllers/folderController.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

router.get('/', folderController.getFolders);
router.post('/', folderController.createFolder);
router.patch('/:folderId', folderController.renameFolder);
router.delete('/:folderId', folderController.deleteFolder);

export default router;

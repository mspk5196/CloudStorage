import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as aclController from '../controllers/aclController.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

// ================= FILE ACL ROUTES =================
router.get('/file/:fileId', aclController.getFileAcl);
router.post('/file/:fileId/share', aclController.shareFile);
router.post('/file/:fileId/link', aclController.updateFileLinkSharing);
router.put('/file/:fileId/:aclId', aclController.updateFileAcl);
router.delete('/file/:fileId/:aclId', aclController.revokeFileAcl);

// ================= FOLDER ACL ROUTES =================
router.get('/:folderId', aclController.getFolderAcl);
router.post('/:folderId/share', aclController.shareFolder);
router.post('/:folderId/link', aclController.updateFolderLinkSharing);
router.put('/:folderId/:aclId', aclController.updateFolderAcl);
router.delete('/:folderId/:aclId', aclController.revokeFolderAcl);

export default router;

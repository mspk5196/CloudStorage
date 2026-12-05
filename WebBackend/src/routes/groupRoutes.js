import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as groupController from '../controllers/groupController.js';

const router = express.Router({ mergeParams: true });
router.use(requireAuth);

router.get('/', groupController.listGroups);
router.post('/', groupController.createGroup);
router.get('/admin-requests', groupController.listAdminRequests);
router.post('/admin-requests/:requestId/review', groupController.reviewAdminRequest);
router.get('/:groupId', groupController.getGroup);
router.post('/:groupId/admin-requests', groupController.createAdminRequest);
router.patch('/:groupId', groupController.updateGroup);
router.delete('/:groupId', groupController.deleteGroup);

router.post('/:groupId/members', groupController.addGroupMember);
router.patch('/:groupId/members/:authUserId', groupController.updateGroupMember);
router.delete('/:groupId/members/:authUserId', groupController.removeGroupMember);

router.post('/:groupId/acl/folder/:folderId', groupController.setGroupFolderAcl);
router.delete('/:groupId/acl/folder/:folderId', groupController.revokeGroupFolderAcl);
router.post('/:groupId/acl/file/:fileId', groupController.setGroupFileAcl);
router.delete('/:groupId/acl/file/:fileId', groupController.revokeGroupFileAcl);

export default router;

import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as memberController from '../controllers/memberController.js';

const router = express.Router({ mergeParams: true }); // get :workspaceId from parent
router.use(requireAuth);

router.post('/', memberController.addMember);
router.delete('/invitations/:authUserId', memberController.revokeInvite);
router.post('/:authUserId/resend-invite', memberController.resendInvite);
router.delete('/:authUserId', memberController.removeMember);
router.patch('/:authUserId/role', memberController.changeMemberRole);
router.get('/roles', memberController.getRoles);
router.post('/roles', memberController.createRole);
router.patch('/roles/:roleId', memberController.updateRole);
router.delete('/roles/:roleId', memberController.deleteRole);
router.patch('/:authUserId/storage-limit', memberController.updateStorageLimit);
router.get('/:authUserId/permissions', memberController.getMemberPermissions);
router.delete('/:authUserId/permissions/:type/:itemId', memberController.revokeMemberPermission);
router.post('/:authUserId/permissions/bulk', memberController.bulkUpdatePermissions);

export default router;

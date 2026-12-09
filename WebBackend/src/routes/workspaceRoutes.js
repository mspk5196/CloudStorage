import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as workspaceController from '../controllers/workspaceController.js';

const router = express.Router();

// All workspace routes require authentication
router.use(requireAuth);

router.get('/', workspaceController.getWorkspaces);
router.post('/', workspaceController.createWorkspace);
router.get('/:id', workspaceController.getWorkspaceById);
router.patch('/:id', workspaceController.updateWorkspace);
router.delete('/:id', workspaceController.deleteWorkspace);
router.post('/:id/delete-request', workspaceController.requestWorkspaceDeletion);
router.post('/:id/delete-confirm', workspaceController.confirmWorkspaceDeletion);
router.get('/:id/transfer/pending', workspaceController.getPendingWorkspaceTransfer);
router.post('/:id/transfer/request', workspaceController.requestWorkspaceTransfer);
router.post('/:id/transfer/verify', workspaceController.verifyWorkspaceTransfer);
router.delete('/:id/transfer/:transferId', workspaceController.cancelWorkspaceTransfer);
router.get('/:id/members', workspaceController.getWorkspaceMembers);
router.post('/verify-invite', workspaceController.verifyInvite);
router.post('/verify-transfer', workspaceController.acceptWorkspaceTransfer);
router.get('/:workspaceId/tasks', workspaceController.getWorkspaceTasks);
router.post('/:workspaceId/tasks/:id/cancel', workspaceController.cancelWorkspaceTask);

export default router;

import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';

const router = express.Router();

// All workspace routes require authentication
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId
      || u.auth_user_id
      || u.id
      || u.user_id
      || u.sub
      || u.user?.id
      || u.user?.userId
      || u.user?.sub;
}

/**
 * GET /api/workspaces
 * Returns all workspaces the authenticated user owns or is a member of.
 */
router.get('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const email = req.user?.email || req.user?.user?.email;
    
    // Automatically convert any pending email invites to the user's actual UUID
    if (email) {
      await WorkspaceMemberModel.reconcileEmailToId(email, authUserId);
    }

    const workspaces = await WorkspaceModel.getByUser(authUserId);
    return res.json({ success: true, data: workspaces });
  } catch (err) {
    console.error('Get workspaces error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch workspaces' });
  }
});

/**
 * POST /api/workspaces
 * Create a new workspace. User becomes owner automatically.
 * Body: { name: string, description?: string }
 */
router.post('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { name, description } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: 'Workspace name is required' });
    }

    const workspace = await WorkspaceModel.create({
      name: name.trim(),
      description: description?.trim() || null,
      authUserId,
    });

    return res.status(201).json({ success: true, data: workspace, message: 'Workspace created' });
  } catch (err) {
    console.error('Create workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create workspace' });
  }
});

/**
 * GET /api/workspaces/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const authUserId  = getAuthUserId(req);
    const workspace   = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    return res.json({ success: true, data: workspace });
  } catch (err) {
    console.error('Get workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch workspace' });
  }
});

/**
 * PATCH /api/workspaces/:id
 * Update workspace name/description (owner only).
 */
router.patch('/:id', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const updated    = await WorkspaceModel.update(req.params.id, authUserId, req.body);
    if (!updated) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    return res.json({ success: true, message: 'Workspace updated' });
  } catch (err) {
    console.error('Update workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update workspace' });
  }
});

/**
 * DELETE /api/workspaces/:id
 * Soft-delete (owner only).
 */
router.delete('/:id', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const deleted    = await WorkspaceModel.delete(req.params.id, authUserId);
    if (!deleted) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    return res.json({ success: true, message: 'Workspace deleted' });
  } catch (err) {
    console.error('Delete workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete workspace' });
  }
});

/**
 * GET /api/workspaces/:id/members
 */
router.get('/:id/members', async (req, res) => {
  try {
    const members = await WorkspaceModel.getMembers(req.params.id);
    return res.json({ success: true, data: members });
  } catch (err) {
    console.error('Get members error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch members' });
  }
});

export default router;

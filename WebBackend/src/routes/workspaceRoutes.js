import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { v4 as uuidv4 } from 'uuid';
import authclient from '@mspkapps/auth-client';
import pool from '../config/db.js';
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

/**
 * POST /api/workspaces/:id/invite
 * Generate an invitation and send an email
 */
router.post('/:id/invite', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    
    // Only owner can invite (for now)
    if (!ws.is_owner) return res.status(403).json({ success: false, message: 'Only workspace owner can invite' });

    const { email, roleId } = req.body;
    if (!email || !roleId) return res.status(400).json({ success: false, message: 'email and roleId required' });

    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await pool.query(`
      INSERT INTO workspace_invitations (uuid, workspace_id, email, role_id, token, expires_at, created_by_auth_user_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [uuidv4(), req.params.id, email, roleId, token, expiresAt, authUserId]);

    // Generate link
    const acceptLink = `http://localhost:5173/workspaces/invite?token=${token}`;
    
    try {
      await authclient.sendMail({
        to: email,
        subject: `You've been invited to join ${ws.name}`,
        html: `<p>You have been invited to join the workspace <strong>${ws.name}</strong>.</p>
               <p>Click the link below to accept the invitation:</p>
               <a href="${acceptLink}">${acceptLink}</a>`,
        fromName: 'Cloud Storage'
      });
    } catch (mailErr) {
      console.error('Failed to send invite email:', mailErr);
    }

    return res.json({ success: true, message: 'Invitation sent' });
  } catch (err) {
    console.error('Invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send invite' });
  }
});

/**
 * GET /api/workspaces/invite/:token/accept
 * Accept an invitation
 */
router.post('/invite/accept', requireAuth, async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token required' });

    const { rows: [invite] } = await pool.query(`
      SELECT * FROM workspace_invitations
      WHERE token = $1 AND status = 'PENDING' AND expires_at > CURRENT_TIMESTAMP
    `, [token]);

    if (!invite) return res.status(400).json({ success: false, message: 'Invalid or expired invitation' });

    // Add to workspace members
    await pool.query(`
      INSERT INTO workspace_members (workspace_id, auth_user_id, role_id)
      VALUES ($1, $2, $3)
      ON CONFLICT (workspace_id, auth_user_id) DO NOTHING
    `, [invite.workspace_id, authUserId, invite.role_id]);

    // Mark invite as accepted
    await pool.query(`
      UPDATE workspace_invitations 
      SET status = 'ACCEPTED', accepted_at = CURRENT_TIMESTAMP, accepted_by_auth_user_id = $1
      WHERE id = $2
    `, [authUserId, invite.id]);

    return res.json({ success: true, message: 'Invitation accepted', workspaceId: invite.workspace_id });
  } catch (err) {
    console.error('Accept invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to accept invite' });
  }
});

/**
 * GET /api/workspaces/:workspaceId/tasks

 * Fetch recent tasks for the workspace (for Progress Page)
 */
router.get('/:workspaceId/tasks', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    // Basic access check
    const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
    if (!ws) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    
    const tasks = await TaskModel.getByWorkspace(req.params.workspaceId, 50);
    return res.json({ success: true, data: tasks });
  } catch (err) {
    console.error('Get tasks error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch tasks' });
  }
});

export default router;

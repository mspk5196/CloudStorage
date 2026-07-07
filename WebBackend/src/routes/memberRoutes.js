import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import authclient from '../auth/authClient.js';

const router = express.Router({ mergeParams: true }); // get :workspaceId from parent
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

/** Verify the requester is owner of the workspace */
async function assertOwner(req, res) {
  const authUserId = getAuthUserId(req);
  const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
  if (!ws) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return null;
  }
  if (!ws.is_owner) {
    res.status(403).json({ success: false, message: 'Only the workspace owner can manage members' });
    return null;
  }
  return { ws, authUserId };
}

/**
 * POST /api/workspaces/:workspaceId/members
 * Add a member by email. Resolves the MSPK user ID via authclient.
 * Body: { email: string, roleId?: number }
 */
router.post('/', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { email, roleId } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ success: false, message: 'email is required' });
    }

    // Look up the user by email via MSPK auth service
    let targetUserId;
    let targetName = null;
    let targetEmail = email.trim();
    try {
      const profile = await authclient.authed(`app/users/by-email?email=${encodeURIComponent(email.trim())}`, {
        method: 'GET',
      });
      targetUserId = profile?.data?.id || profile?.data?.user_id || profile?.data?.userId;
      targetName = profile?.data?.name || profile?.data?.username || null;
      if (profile?.data?.email) targetEmail = profile.data.email;
    } catch (e) {
      console.error('[Members] MSPK user lookup failed:', e.message);
      // Fallback: store by email directly — some auth setups use email as ID
      targetUserId = email.trim();
    }

    if (!targetUserId) {
      return res.status(404).json({ success: false, message: 'No MSPK account found for this email' });
    }

    // Can't add yourself
    if (targetUserId === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'You are already the owner of this workspace' });
    }

    const member = await WorkspaceMemberModel.addMember(
      req.params.workspaceId,
      targetUserId,
      ctx.authUserId,
      roleId || null,
      targetName,
      targetEmail
    );

    return res.status(201).json({ success: true, data: member, message: 'Member added' });
  } catch (err) {
    console.error('[Members] Add error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to add member' });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/members/:authUserId
 * Remove a member from the workspace.
 */
router.delete('/:authUserId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const removed = await WorkspaceMemberModel.removeMember(
      req.params.workspaceId,
      req.params.authUserId,
      ctx.ws.owner_auth_user_id
    );
    if (!removed) return res.status(404).json({ success: false, message: 'Member not found' });
    return res.json({ success: true, message: 'Member removed' });
  } catch (err) {
    console.error('[Members] Remove error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to remove member' });
  }
});

/**
 * PATCH /api/workspaces/:workspaceId/members/:authUserId/role
 * Change a member's role. Body: { roleId: number }
 */
router.patch('/:authUserId/role', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { roleId } = req.body;
    if (!roleId) return res.status(400).json({ success: false, message: 'roleId is required' });

    const updated = await WorkspaceMemberModel.changeMemberRole(
      req.params.workspaceId,
      req.params.authUserId,
      roleId
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Member not found' });
    return res.json({ success: true, message: 'Member role updated' });
  } catch (err) {
    console.error('[Members] Role change error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to update role' });
  }
});

/**
 * GET /api/workspaces/:workspaceId/roles
 * List all roles in the workspace.
 */
router.get('/roles', async (req, res) => {
  try {
    const roles = await WorkspaceMemberModel.getRoles(req.params.workspaceId);
    return res.json({ success: true, data: roles });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch roles' });
  }
});

export default router;

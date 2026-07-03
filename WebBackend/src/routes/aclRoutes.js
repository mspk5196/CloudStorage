import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { ACLModel } from '../models/ACLModel.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

async function assertOwner(req, res) {
  const authUserId = getAuthUserId(req);
  const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
  if (!ws) { res.status(404).json({ success: false, message: 'Workspace not found' }); return null; }
  if (!ws.is_owner) { res.status(403).json({ success: false, message: 'Owner access required' }); return null; }
  return { ws, authUserId };
}

/**
 * GET /api/workspaces/:workspaceId/acl/:folderId
 * Get all ACL entries for a folder (admin/owner only).
 */
router.get('/:folderId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const entries = await ACLModel.getForFolder(req.params.folderId);
    return res.json({ success: true, data: entries });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/workspaces/:workspaceId/acl/:folderId/:authUserId
 * Set/update access for a specific member on a folder.
 * Body: { accessLevel: 'READ'|'WRITE'|'FULL', storageLimitBytes?: number|null }
 */
router.put('/:folderId/:targetUserId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { accessLevel, storageLimitBytes } = req.body;
    const VALID_LEVELS = ['READ', 'WRITE', 'FULL'];
    if (!VALID_LEVELS.includes(accessLevel)) {
      return res.status(400).json({
        success: false,
        message: `accessLevel must be one of: ${VALID_LEVELS.join(', ')}`,
      });
    }

    await ACLModel.setAccess(
      req.params.folderId,
      req.params.workspaceId,
      req.params.targetUserId,
      accessLevel,
      storageLimitBytes ?? null,
      ctx.authUserId
    );

    return res.json({ success: true, message: 'Access updated' });
  } catch (err) {
    console.error('[ACL] Set error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/acl/:folderId/:authUserId
 * Revoke a member's access to a folder.
 */
router.delete('/:folderId/:targetUserId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const ok = await ACLModel.revokeAccess(req.params.folderId, req.params.targetUserId);
    if (!ok) return res.status(404).json({ success: false, message: 'ACL entry not found' });
    return res.json({ success: true, message: 'Access revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;

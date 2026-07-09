import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import authclient from '../auth/authClient.js';
import pool from '../config/db.js';
import crypto from 'crypto';

const router = express.Router({ mergeParams: true }); // get :workspaceId from parent
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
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

    const { email, roleId, storageLimitBytes } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ success: false, message: 'email is required' });
    }

    const currentUserEmail = getUserEmail(req);
    if (currentUserEmail && email.trim().toLowerCase() === currentUserEmail.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'You cannot add yourself as a member' });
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
      // Fallback: store by email directly
      targetUserId = email.trim();
    }

    if (!targetUserId) {
      return res.status(404).json({ success: false, message: 'No MSPK account found for this email' });
    }

    if (targetUserId === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'You are already the owner of this workspace' });
    }

    const { rows: [existingMember] } = await pool.query(`
      SELECT id FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2
    `, [req.params.workspaceId, targetUserId]);
    if (existingMember) {
      return res.status(400).json({ success: false, message: 'This member has already been added to the workspace' });
    }

    // Rule B Enforcement: Automatically prune specific file/folder ACL configs for this user
    await pool.query(`
      DELETE FROM file_acl WHERE workspace_id = $1 AND (lower(email) = lower($2) OR auth_user_id = $3)
    `, [req.params.workspaceId, targetEmail, targetUserId]);

    await pool.query(`
      DELETE FROM folder_acl WHERE workspace_id = $1 AND (lower(email) = lower($2) OR auth_user_id = $3)
    `, [req.params.workspaceId, targetEmail, targetUserId]);

    // Generate secure verification token
    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteTokenExpiresAt = new Date();
    inviteTokenExpiresAt.setDate(inviteTokenExpiresAt.getDate() + 7); // 7 days

    const member = await WorkspaceMemberModel.addMember(
      req.params.workspaceId,
      targetUserId,
      ctx.authUserId,
      roleId || null,
      targetName,
      targetEmail,
      'INACTIVE',
      inviteToken,
      inviteTokenExpiresAt,
      storageLimitBytes ? parseInt(storageLimitBytes) : null
    );

    // Send verification email
    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const acceptLink = `${origin}/workspaces/verify-invite?token=${inviteToken}`;
    try {
      await authclient.sendMail({
        to: targetEmail,
        subject: `Workspace Invitation: Join ${ctx.ws.name}`,
        html: `<p>You have been added to the workspace <strong>${ctx.ws.name}</strong> as a member.</p>
               <p>Please click the link below to verify your email and activate your workspace access:</p>
               <a href="${acceptLink}">${acceptLink}</a>`,
        fromName: 'Cloud Storage'
      });
    } catch (mailErr) {
      console.error('[Members] Failed to send invite email:', mailErr);
    }

    return res.status(201).json({ success: true, data: member, message: 'Member invited. A verification email has been sent.' });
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

    if (req.params.authUserId === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'You cannot remove yourself from the workspace' });
    }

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

/**
 * PATCH /api/workspaces/:workspaceId/members/:authUserId/storage-limit
 * Update storage limit for a workspace member with downsizing validation.
 */
router.patch('/:authUserId/storage-limit', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { storageLimitBytes } = req.body;
    const limit = storageLimitBytes !== undefined && storageLimitBytes !== null ? parseInt(storageLimitBytes) : null;

    if (limit !== null) {
      // Downsizing Guardrail: check currently consumed space
      const { rows: [consumption] } = await pool.query(
        "SELECT COALESCE(SUM(file_size), 0) as consumed FROM files WHERE workspace_id = $1 AND created_by_auth_user_id = $2 AND status = 'ACTIVE'",
        [req.params.workspaceId, req.params.authUserId]
      );
      const consumed = parseInt(consumption.consumed || 0);
      if (limit < consumed) {
        return res.status(400).json({
          success: false,
          message: `Cannot lower storage limit to ${limit} bytes. Member is currently consuming ${consumed} bytes.`
        });
      }
    }

    const { rowCount } = await pool.query(`
      UPDATE workspace_members
      SET storage_limit_bytes = $1, updated_at = NOW()
      WHERE workspace_id = $2 AND auth_user_id = $3
    `, [limit, req.params.workspaceId, req.params.authUserId]);

    if (rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    return res.json({ success: true, message: 'Member storage limit updated' });
  } catch (err) {
    console.error('[Members] Storage limit change error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to update storage limit' });
  }
});

/**
 * GET /api/workspaces/:workspaceId/members/:authUserId/permissions
 * Get all file and folder permissions (ACLs) for a workspace member.
 */
router.get('/:authUserId/permissions', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { rows: [member] } = await pool.query(
      "SELECT * FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2",
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    const { rows: fileAcls } = await pool.query(
      `SELECT fa.file_id, fa.access_level, f.file_name as name 
       FROM file_acl fa
       JOIN files f ON fa.file_id = f.id
       WHERE fa.workspace_id = $1 AND fa.auth_user_id = $2`,
      [req.params.workspaceId, member.auth_user_id]
    );

    const { rows: folderAcls } = await pool.query(
      `SELECT fa.folder_id, fa.access_level, f.name 
       FROM folder_acl fa
       JOIN folders f ON fa.folder_id = f.id
       WHERE fa.workspace_id = $1 AND fa.auth_user_id = $2`,
      [req.params.workspaceId, member.auth_user_id]
    );

    const permissions = [
      ...fileAcls.map(fa => ({ id: fa.file_id, type: 'file', accessLevel: fa.access_level, name: fa.name })),
      ...folderAcls.map(fa => ({ id: fa.folder_id, type: 'folder', accessLevel: fa.access_level, name: fa.name }))
    ];

    return res.json({ success: true, permissions });
  } catch (err) {
    console.error('[Members] Get permissions error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to get permissions' });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/members/:authUserId/permissions/:type/:itemId
 * Revoke a specific file or folder permission for a workspace member.
 */
router.delete('/:authUserId/permissions/:type/:itemId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { type, itemId } = req.params;
    const { rows: [member] } = await pool.query(
      "SELECT * FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2",
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    if (type === 'file') {
      await pool.query(
        "DELETE FROM file_acl WHERE workspace_id = $1 AND auth_user_id = $2 AND file_id = $3",
        [req.params.workspaceId, member.auth_user_id, itemId]
      );
    } else if (type === 'folder') {
      await pool.query(
        "DELETE FROM folder_acl WHERE workspace_id = $1 AND auth_user_id = $2 AND folder_id = $3",
        [req.params.workspaceId, member.auth_user_id, itemId]
      );
    } else {
      return res.status(400).json({ success: false, message: 'Invalid permission type' });
    }

    return res.json({ success: true, message: 'Permission revoked successfully' });
  } catch (err) {
    console.error('[Members] Revoke permission error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to revoke permission' });
  }
});

/**
 * POST /api/workspaces/:workspaceId/members/:authUserId/permissions/bulk
 * Bulk update file/folder permissions (ACLs) for a workspace member.
 */
router.post('/:authUserId/permissions/bulk', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ success: false, message: 'permissions must be an array' });
    }

    // Retrieve target member
    const { rows: [member] } = await pool.query(
      "SELECT * FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2",
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    if (member.status !== 'ACTIVE') {
      return res.status(400).json({ success: false, message: 'Cannot configure permissions for an Inactive member' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const p of permissions) {
        const { id, type, accessLevel } = p;
        if (type === 'file') {
          // Check if exists
          const { rows: [existing] } = await client.query(
            "SELECT id FROM file_acl WHERE file_id = $1 AND auth_user_id = $2",
            [id, member.auth_user_id]
          );
          if (existing) {
            await client.query(
              "UPDATE file_acl SET access_level = $1 WHERE id = $2",
              [accessLevel, existing.id]
            );
          } else {
            await client.query(
              "INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level, email, granted_by) VALUES ($1, $2, $3, $4, $5, $6)",
              [id, req.params.workspaceId, member.auth_user_id, accessLevel, member.email, ctx.authUserId]
            );
          }
        } else if (type === 'folder') {
          // Check if exists
          const { rows: [existing] } = await client.query(
            "SELECT id FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2",
            [id, member.auth_user_id]
          );
          if (existing) {
            await client.query(
              "UPDATE folder_acl SET access_level = $1 WHERE id = $2",
              [accessLevel, existing.id]
            );
          } else {
            await client.query(
              "INSERT INTO folder_acl (folder_id, workspace_id, auth_user_id, access_level, email, granted_by) VALUES ($1, $2, $3, $4, $5, $6)",
              [id, req.params.workspaceId, member.auth_user_id, accessLevel, member.email, ctx.authUserId]
            );
          }
        }
      }
      await client.query('COMMIT');
      return res.json({ success: true, message: 'Permissions updated successfully' });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('[Members] Bulk permissions update error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update permissions' });
  }
});

export default router;

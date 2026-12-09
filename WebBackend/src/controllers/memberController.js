import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import authclient from '../auth/authClient.js';
import pool from '../config/db.js';
import crypto from 'crypto';
import emailClient from '../services/emailClient.js';
import { logWorkspaceEvent } from '../utils/auditHelper.js';
import {
  assertCapability,
  getAuthUserId,
  getUserEmail,
  getWorkspaceMemberContext,
  ALL_CAPABILITIES,
} from '../middleware/workspaceAuth.js';

export const getMembers = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ctx.isOwner && (!ctx.member || ctx.member.status !== 'ACTIVE' || ctx.expired)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    const members = await WorkspaceModel.getMembers(req.params.workspaceId);
    return res.json({ success: true, data: members });
  } catch (err) {
    console.error('Get members error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch members' });
  }
};

export const addMember = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_INVITE');
    if (!ctx) return;

    const { email, roleId, storageLimitBytes, expiresAt } = req.body;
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

    if (roleId) {
      const { rows: [targetRole] } = await pool.query(
        'SELECT id, name FROM roles WHERE id = $1 AND workspace_id = $2',
        [roleId, req.params.workspaceId]
      );
      if (!targetRole) {
        return res.status(400).json({ success: false, message: 'Invalid role selected' });
      }
      if (targetRole.name?.toLowerCase() === 'owner') {
        return res.status(400).json({ success: false, message: 'The Owner role is reserved for the workspace creator' });
      }
    }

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
      storageLimitBytes ? parseInt(storageLimitBytes) : null,
      expiresAt || null
    );

    // Send verification email via Central Email Service
    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const acceptLink = `${origin}/workspaces/verify-invite?token=${inviteToken}`;
    try {
      await emailClient.sendWorkspaceInvitation({
        to: targetEmail,
        inviterName: ctx.ws.name ? `Workspace "${ctx.ws.name}"` : 'MSPK Cloud Storage',
        workspaceName: ctx.ws.name,
        inviteLink: acceptLink
      });
    } catch (mailErr) {
      console.error('[Members] Failed to send invite email:', mailErr);
    }

    return res.status(201).json({ success: true, data: member, message: 'Member invited. A verification email has been sent.' });
  } catch (err) {
    console.error('[Members] Add error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to add member' });
  }
};

export const removeMember = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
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
};

export const changeMemberRole = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
    if (!ctx) return;

    const { roleId } = req.body;
    if (!roleId) return res.status(400).json({ success: false, message: 'roleId is required' });

    if (!ctx.isOwner && String(req.params.authUserId).toLowerCase() === String(ctx.authUserId).toLowerCase()) {
      return res.status(403).json({ success: false, message: 'You cannot change your own role' });
    }

    const { rows: [targetRole] } = await pool.query(
      'SELECT id, name FROM roles WHERE id = $1 AND workspace_id = $2',
      [roleId, req.params.workspaceId]
    );
    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }
    if (targetRole.name?.toLowerCase() === 'owner') {
      return res.status(400).json({ success: false, message: 'The Owner role is reserved for the workspace creator' });
    }

    const updated = await WorkspaceMemberModel.changeMemberRole(
      req.params.workspaceId,
      req.params.authUserId,
      roleId
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Member not found' });
    await logWorkspaceEvent({
      workspaceId: req.params.workspaceId,
      authUserId: ctx.authUserId,
      action: 'CHANGE_MEMBER_ROLE',
      itemType: 'member',
      itemName: req.params.authUserId,
      details: { roleId },
    });
    return res.json({ success: true, message: 'Member role updated' });
  } catch (err) {
    console.error('[Members] Role change error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to update role' });
  }
};

export const getRoles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await WorkspaceMemberModel.ensureDefaultRoles(req.params.workspaceId, authUserId || 'system');
    const roles = await WorkspaceMemberModel.getRoles(req.params.workspaceId);
    return res.json({ success: true, data: roles, allCapabilities: ALL_CAPABILITIES });
  } catch (err) {
    console.error('[Members] Get roles error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch roles' });
  }
};

export const createRole = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'WORKSPACE_SETTINGS');
    if (!ctx) return;
    const { name, description, capabilities } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Role name is required' });

    const role = await WorkspaceMemberModel.createRole(req.params.workspaceId, {
      name,
      description: description || '',
      capabilities: capabilities || {},
      createdBy: ctx.authUserId,
    });
    return res.status(201).json({ success: true, data: role, message: 'Role created' });
  } catch (err) {
    console.error('[Members] Create role error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to create role' });
  }
};

export const updateRole = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'WORKSPACE_SETTINGS');
    if (!ctx) return;
    if (!ctx.isOwner && ctx.member && String(ctx.member.role_id) === String(req.params.roleId)) {
      return res.status(403).json({ success: false, message: 'You cannot modify permissions for your own assigned role' });
    }
    const { rows: [existingRole] } = await pool.query(
      'SELECT id, name, is_default FROM roles WHERE id = $1 AND workspace_id = $2',
      [req.params.roleId, req.params.workspaceId]
    );
    if (!existingRole) return res.status(404).json({ success: false, message: 'Role not found' });
    if (existingRole.is_default || existingRole.name?.toLowerCase() === 'owner') {
      return res.status(403).json({ success: false, message: 'Built-in roles cannot be modified' });
    }
    const { name, description, capabilities } = req.body;
    const updated = await WorkspaceMemberModel.updateRole(req.params.workspaceId, req.params.roleId, {
      name,
      description,
      capabilities,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Role not found' });
    return res.json({ success: true, data: updated, message: 'Role updated' });
  } catch (err) {
    console.error('[Members] Update role error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to update role' });
  }
};

export const deleteRole = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'WORKSPACE_SETTINGS');
    if (!ctx) return;
    if (!ctx.isOwner && ctx.member && String(ctx.member.role_id) === String(req.params.roleId)) {
      return res.status(403).json({ success: false, message: 'You cannot delete your own assigned role' });
    }
    const deleted = await WorkspaceMemberModel.deleteRole(req.params.workspaceId, req.params.roleId);
    if (!deleted) return res.status(404).json({ success: false, message: 'Role not found or is default' });
    return res.json({ success: true, message: 'Role deleted' });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message || 'Failed to delete role' });
  }
};

export const resendInvite = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_INVITE');
    if (!ctx) return;

    const { rows: [member] } = await pool.query(`
      SELECT * FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2
    `, [req.params.workspaceId, req.params.authUserId]);

    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });
    if (member.status === 'ACTIVE') {
      return res.status(400).json({ success: false, message: 'Member has already accepted the invitation' });
    }

    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteTokenExpiresAt = new Date();
    inviteTokenExpiresAt.setDate(inviteTokenExpiresAt.getDate() + 7);

    await pool.query(`
      UPDATE workspace_members
      SET invite_token = $1, invite_token_expires_at = $2, updated_at = NOW()
      WHERE id = $3
    `, [inviteToken, inviteTokenExpiresAt, member.id]);

    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const acceptLink = `${origin}/workspaces/verify-invite?token=${inviteToken}`;
    await emailClient.sendWorkspaceInvitation({
      to: member.email || member.auth_user_id,
      inviterName: ctx.ws.name ? `Workspace "${ctx.ws.name}"` : 'MSPK Cloud Storage',
      workspaceName: ctx.ws.name,
      inviteLink: acceptLink,
    });

    return res.json({ success: true, message: 'Invitation resent', inviteLink: acceptLink });
  } catch (err) {
    console.error('[Members] Resend invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to resend invitation' });
  }
};

export const revokeInvite = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_INVITE');
    if (!ctx) return;

    const result = await pool.query(`
      DELETE FROM workspace_members
      WHERE workspace_id = $1 AND auth_user_id = $2 AND status = 'INACTIVE'
    `, [req.params.workspaceId, req.params.authUserId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Pending invitation not found' });
    }
    return res.json({ success: true, message: 'Invitation revoked' });
  } catch (err) {
    console.error('[Members] Revoke invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to revoke invitation' });
  }
};

export const updateStorageLimit = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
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

    await logWorkspaceEvent({
      workspaceId: req.params.workspaceId,
      authUserId: ctx.authUserId,
      action: 'UPDATE_MEMBER_QUOTA',
      itemType: 'member',
      itemName: req.params.authUserId,
      details: { storageLimitBytes: limit },
    });

    return res.json({ success: true, message: 'Member storage limit updated' });
  } catch (err) {
    console.error('[Members] Storage limit change error:', err);
    return res.status(400).json({ success: false, message: err.message || 'Failed to update storage limit' });
  }
};

export const getMemberPermissions = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
    if (!ctx) return;

    const { rows: [member] } = await pool.query(
      `SELECT wm.*, (w.owner_auth_user_id = wm.auth_user_id) as is_owner 
       FROM workspace_members wm 
       JOIN workspaces w ON w.id = wm.workspace_id 
       WHERE wm.workspace_id = $1 AND wm.auth_user_id = $2`,
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    if (member.is_owner) {
      return res.status(400).json({ success: false, message: 'Workspace owner has full access, permissions are not applicable' });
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
};

export const revokeMemberPermission = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
    if (!ctx) return;

    const { type, itemId } = req.params;
    const { rows: [member] } = await pool.query(
      `SELECT wm.*, (w.owner_auth_user_id = wm.auth_user_id) as is_owner 
       FROM workspace_members wm 
       JOIN workspaces w ON w.id = wm.workspace_id 
       WHERE wm.workspace_id = $1 AND wm.auth_user_id = $2`,
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    if (member.is_owner) {
      return res.status(400).json({ success: false, message: 'Workspace owner has full access, permissions are not applicable' });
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
};

export const bulkUpdatePermissions = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'MEMBERS_MANAGE');
    if (!ctx) return;

    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ success: false, message: 'permissions must be an array' });
    }

    // Retrieve target member
    const { rows: [member] } = await pool.query(
      `SELECT wm.*, (w.owner_auth_user_id = wm.auth_user_id) as is_owner 
       FROM workspace_members wm 
       JOIN workspaces w ON w.id = wm.workspace_id 
       WHERE wm.workspace_id = $1 AND wm.auth_user_id = $2`,
      [req.params.workspaceId, req.params.authUserId]
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in workspace' });
    }

    if (member.is_owner) {
      return res.status(400).json({ success: false, message: 'Workspace owner has full access, permissions are not applicable' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const p of permissions) {
        const { id, type, accessLevel, expiresAt = null } = p;
        if (type === 'file') {
          if (accessLevel === 'REVOKE' || accessLevel === 'INHERIT') {
            await client.query(
              "DELETE FROM file_acl WHERE file_id = $1 AND auth_user_id = $2",
              [id, member.auth_user_id]
            );
            continue;
          }
          const { rows: [existing] } = await client.query(
            "SELECT id FROM file_acl WHERE file_id = $1 AND auth_user_id = $2",
            [id, member.auth_user_id]
          );
          if (existing) {
            await client.query(
              "UPDATE file_acl SET access_level = $1, expires_at = $2 WHERE id = $3",
              [accessLevel, expiresAt, existing.id]
            );
          } else {
            await client.query(
              "INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level, email, granted_by, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
              [id, req.params.workspaceId, member.auth_user_id, accessLevel, member.email, ctx.authUserId, expiresAt]
            );
          }
        } else if (type === 'folder') {
          if (accessLevel === 'REVOKE' || accessLevel === 'INHERIT') {
            await client.query(
              "DELETE FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2",
              [id, member.auth_user_id]
            );
            continue;
          }
          const { rows: [existing] } = await client.query(
            "SELECT id FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2",
            [id, member.auth_user_id]
          );
          if (existing) {
            await client.query(
              "UPDATE folder_acl SET access_level = $1, expires_at = $2 WHERE id = $3",
              [accessLevel, expiresAt, existing.id]
            );
          } else {
            await client.query(
              "INSERT INTO folder_acl (folder_id, workspace_id, auth_user_id, access_level, email, granted_by, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
              [id, req.params.workspaceId, member.auth_user_id, accessLevel, member.email, ctx.authUserId, expiresAt]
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
};

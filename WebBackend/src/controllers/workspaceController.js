import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import { v4 as uuidv4 } from 'uuid';
import authclient from '@mspkapps/auth-client';
import pool from '../config/db.js';
import emailClient from '../services/emailClient.js';
import { getWorkspaceMemberContext } from '../middleware/workspaceAuth.js';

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

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
}

export const getWorkspaces = async (req, res) => {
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
};

export const createWorkspace = async (req, res) => {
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
};

export const getWorkspaceById = async (req, res) => {
  try {
    const authUserId  = getAuthUserId(req);
    const ctx = await getWorkspaceMemberContext(req.params.id, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });
    return res.json({
      success: true,
      data: {
        ...ctx.ws,
        capabilities: ctx.capabilities || {},
        role_name: ctx.isOwner ? 'Owner' : (ctx.member?.role_name || (ctx.ws?.is_group_only ? 'Group Member' : 'Member')),
      },
    });
  } catch (err) {
    console.error('Get workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch workspace' });
  }
};

export const updateWorkspace = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const updated    = await WorkspaceModel.update(req.params.id, authUserId, req.body);
    if (!updated) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    return res.json({ success: true, message: 'Workspace updated' });
  } catch (err) {
    console.error('Update workspace error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update workspace' });
  }
};

export const deleteWorkspace = async (req, res) => {
  return res.status(400).json({ 
    success: false, 
    message: 'Workspace deletion requires security code verification. Use delete-request and delete-confirm endpoints.' 
  });
};

export const requestWorkspaceDeletion = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) {
      return res.status(403).json({ success: false, message: 'Only workspace owner can delete workspace' });
    }

    const email = getUserEmail(req);
    if (!email) {
      return res.status(400).json({ success: false, message: 'Owner email not found in request context' });
    }

    // Generate a 6-digit security code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry

    await WorkspaceModel.setDeleteSecurityCode(req.params.id, authUserId, code, expiresAt);

    // Send email with security code via Central Email Service
    await emailClient.sendWorkspaceDeletionCode({
      to: email,
      workspaceName: ws.name,
      code
    });

    return res.json({ success: true, message: 'Security code sent to email' });
  } catch (err) {
    console.error('Request workspace deletion error:', err);
    return res.status(500).json({ success: false, message: 'Failed to request workspace deletion' });
  }
};

export const confirmWorkspaceDeletion = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Security code is required' });
    }

    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) {
      return res.status(403).json({ success: false, message: 'Only workspace owner can delete workspace' });
    }

    const record = await WorkspaceModel.getDeleteSecurityCode(req.params.id, authUserId);
    if (!record || !record.delete_security_code) {
      return res.status(400).json({ success: false, message: 'No deletion request found. Please request a code first.' });
    }

    if (record.delete_security_code !== code.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid security code' });
    }

    const expiresAt = new Date(record.delete_security_code_expires_at);
    if (expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Security code has expired. Please request a new code.' });
    }

    // Before deletion, find root files & folders to queue deletion tasks for online devices
    const { rows: rootFolders } = await pool.query(`
      SELECT f.id, f.name, f.device_id
      FROM folders f
      JOIN devices d ON d.id = f.device_id
      WHERE f.workspace_id = $1 AND f.parent_folder_id IS NULL AND d.status = 'ONLINE'
    `, [req.params.id]);

    const { rows: rootFiles } = await pool.query(`
      SELECT f.id, f.relative_path, f.device_id
      FROM files f
      JOIN devices d ON d.id = f.device_id
      WHERE f.workspace_id = $1 AND f.folder_id IS NULL AND f.status = 'ACTIVE' AND d.status = 'ONLINE'
    `, [req.params.id]);

    // Queue DELETE_FOLDER tasks for online folders
    for (const folder of rootFolders) {
      try {
        await TaskModel.create({
          deviceId: folder.device_id,
          action: 'DELETE_FOLDER',
          payload: { path: folder.name }
        });
      } catch (e) {
        console.error(`Failed to queue DELETE_FOLDER for folder ${folder.name}:`, e);
      }
    }

    // Queue DELETE_FILE tasks for online files
    for (const file of rootFiles) {
      try {
        await TaskModel.create({
          deviceId: file.device_id,
          action: 'DELETE_FILE',
          payload: { path: file.relative_path }
        });
      } catch (e) {
        console.error(`Failed to queue DELETE_FILE for file ${file.relative_path}:`, e);
      }
    }

    // Code is valid, perform deletion in DB
    const deleted = await WorkspaceModel.delete(req.params.id, authUserId);
    if (!deleted) {
      return res.status(500).json({ success: false, message: 'Failed to delete workspace' });
    }

    // Clear deletion code info
    await WorkspaceModel.clearDeleteSecurityCode(req.params.id, authUserId);

    return res.json({ success: true, message: 'Workspace deleted successfully' });
  } catch (err) {
    console.error('Confirm workspace deletion error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete workspace' });
  }
};

export const getWorkspaceMembers = async (req, res) => {
  try {
    const members = await WorkspaceModel.getMembers(req.params.id);
    return res.json({ success: true, data: members });
  } catch (err) {
    console.error('Get members error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch members' });
  }
};

export const inviteMember = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });
    
    // Only owner can invite (for now)
    if (!ws.is_owner) return res.status(403).json({ success: false, message: 'Only workspace owner can invite' });

    const { email, roleId } = req.body;
    if (!email || !roleId) return res.status(400).json({ success: false, message: 'email and roleId required' });

    const currentUserEmail = getUserEmail(req);
    if (currentUserEmail && email.trim().toLowerCase() === currentUserEmail.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'You cannot invite yourself' });
    }

    const { rows: [existingInvite] } = await pool.query(`
      SELECT id FROM workspace_invitations 
      WHERE workspace_id = $1 AND lower(email) = lower($2) AND status = 'PENDING'
    `, [req.params.id, email.trim()]);
    if (existingInvite) {
      return res.status(400).json({ success: false, message: 'An invitation is already pending for this email' });
    }

    // Try to see if they are already a member via auth_user_id (if we can resolve it)
    try {
      const data = await authclient.authed(`users/lookup?email=${encodeURIComponent(email.trim())}`);
      const targetUserId = data?.data?.id || data?.data?.userId;
      if (targetUserId) {
        const { rows: [existingMember] } = await pool.query(`
          SELECT id FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2
        `, [req.params.id, targetUserId]);
        if (existingMember) {
          return res.status(400).json({ success: false, message: 'This user is already a member of the workspace' });
        }
      }
    } catch (e) {}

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
      await emailClient.sendWorkspaceInvitation({
        to: email,
        inviterName: ws.name ? `Workspace "${ws.name}"` : 'MSPK Cloud Storage',
        workspaceName: ws.name,
        inviteLink: acceptLink
      });
    } catch (mailErr) {
      console.error('Failed to send invite email:', mailErr);
    }

    return res.json({ success: true, message: 'Invitation sent' });
  } catch (err) {
    console.error('Invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send invite' });
  }
};

export const acceptInvite = async (req, res) => {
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
};

export const verifyInvite = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token required' });

    const { rows: [member] } = await pool.query(`
      SELECT * FROM workspace_members
      WHERE invite_token = $1 AND status = 'INACTIVE' AND invite_token_expires_at > CURRENT_TIMESTAMP
    `, [token]);

    if (!member) {
      return res.status(400).json({ success: false, message: 'Invalid, expired or already accepted invitation' });
    }

    // Update status to ACTIVE
    await pool.query(`
      UPDATE workspace_members
      SET status = 'ACTIVE', invite_token = NULL, invite_token_expires_at = NULL, joined_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [member.id]);

    return res.json({ success: true, message: 'Workspace membership activated successfully', workspaceId: member.workspace_id });
  } catch (err) {
    console.error('Verify invite error:', err);
    return res.status(500).json({ success: false, message: 'Failed to verify invite' });
  }
};

export const getWorkspaceTasks = async (req, res) => {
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
};

export const cancelWorkspaceTask = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
    if (!ws) return res.status(403).json({ success: false, message: 'Not authorized or workspace not found' });

    await TaskModel.cancelTask(req.params.id);
    return res.json({ success: true, message: 'Task cancelled successfully' });
  } catch (err) {
    console.error('Cancel task error:', err);
    return res.status(500).json({ success: false, message: 'Failed to cancel task' });
  }
};

export const updatePolicies = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) return res.status(403).json({ success: false, message: 'Only the workspace owner can update policies' });

    const { allow_external_sharing, disable_public_links_for_viewers, require_2fa_for_admins } = req.body;
    const nextPolicies = {
      ...(ws.policy_settings || {}),
      ...(allow_external_sharing !== undefined ? { allow_external_sharing: !!allow_external_sharing } : {}),
      ...(disable_public_links_for_viewers !== undefined ? { disable_public_links_for_viewers: !!disable_public_links_for_viewers } : {}),
      ...(require_2fa_for_admins !== undefined ? { require_2fa_for_admins: !!require_2fa_for_admins } : {}),
    };

    const { rows: [updated] } = await pool.query(
      'UPDATE workspaces SET policy_settings = $1 WHERE id = $2 RETURNING *',
      [JSON.stringify(nextPolicies), ws.id]
    );

    return res.json({ success: true, data: updated, message: 'Workspace policies updated' });
  } catch (err) {
    console.error('Update policies error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update policies' });
  }
};

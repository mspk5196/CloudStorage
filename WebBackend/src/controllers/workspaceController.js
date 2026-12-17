import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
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

let transferTableReady = false;
async function ensureTransferTable() {
  if (transferTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS workspace_transfers (
      id SERIAL PRIMARY KEY,
      workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      from_auth_user_id VARCHAR(255) NOT NULL,
      from_email VARCHAR(255),
      to_email VARCHAR(255) NOT NULL,
      to_auth_user_id VARCHAR(255),
      otp_code VARCHAR(16),
      otp_expires_at TIMESTAMP,
      otp_verified BOOLEAN DEFAULT FALSE,
      invite_token VARCHAR(255),
      invite_expires_at TIMESTAMP,
      status VARCHAR(50) NOT NULL DEFAULT 'OTP_PENDING',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP
    )
  `);
  transferTableReady = true;
}

async function getUserMfaEnabled(req) {
  try {
    const resp = await authclient.authed('user/mfa/status', {
      method: 'GET',
      headers: { Authorization: `Bearer ${req.token}` },
    });
    const d = resp?.data || resp;
    return d?.mfa_enabled === true;
  } catch (_) {
    return false;
  }
}

export const getPendingWorkspaceTransfer = async (req, res) => {
  try {
    await ensureTransferTable();
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) return res.status(403).json({ success: false, message: 'Only the workspace owner can view transfer status' });

    const { rows: [pending] } = await pool.query(`
      SELECT id, workspace_id, to_email, status, created_at, invite_expires_at
      FROM workspace_transfers
      WHERE workspace_id = $1 AND status = 'INVITE_PENDING' AND invite_expires_at > CURRENT_TIMESTAMP
      ORDER BY created_at DESC
      LIMIT 1
    `, [ws.id]);

    return res.json({ success: true, data: pending || null });
  } catch (err) {
    console.error('Get pending transfer error:', err);
    return res.status(500).json({ success: false, message: 'Failed to check pending transfer' });
  }
};

export const requestWorkspaceTransfer = async (req, res) => {
  try {
    await ensureTransferTable();
    const authUserId = getAuthUserId(req);
    const ownerEmail = getUserEmail(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) {
      return res.status(403).json({ success: false, message: 'Only the workspace creator/owner can transfer this workspace' });
    }

    const rawTarget = req.body.targetEmail ?? req.body.toEmail ?? req.body.email;
    const cleanEmail = (rawTarget || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please enter a valid recipient email address' });
    }
    if (ownerEmail && cleanEmail === ownerEmail.trim().toLowerCase()) {
      return res.status(400).json({ success: false, message: 'You are already the owner of this workspace' });
    }

    let toAuthUserId = null;
    try {
      const profile = await authclient.authed(`app/users/by-email?email=${encodeURIComponent(cleanEmail)}`, {
        method: 'GET',
      });
      toAuthUserId = profile?.data?.id || profile?.data?.user_id || profile?.data?.userId || null;
    } catch (_) {}

    if (toAuthUserId && String(toAuthUserId) === String(authUserId)) {
      return res.status(400).json({ success: false, message: 'You are already the owner of this workspace' });
    }

    const requires2FA = await getUserMfaEnabled(req);
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      `UPDATE workspace_transfers SET status = 'CANCELLED' WHERE workspace_id = $1 AND status = 'OTP_PENDING'`,
      [ws.id]
    );

    const { rows: [transfer] } = await pool.query(`
      INSERT INTO workspace_transfers (workspace_id, from_auth_user_id, from_email, to_email, to_auth_user_id, otp_code, otp_expires_at, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'OTP_PENDING')
      RETURNING id, workspace_id, to_email, status, created_at
    `, [ws.id, authUserId, ownerEmail || null, cleanEmail, toAuthUserId, otpCode, otpExpiresAt]);

    if (ownerEmail) {
      await emailClient.sendWorkspaceTransferOtp({
        to: ownerEmail,
        workspaceName: ws.name,
        targetEmail: cleanEmail,
        code: otpCode,
      });
    }

    return res.json({
      success: true,
      data: { transferId: transfer.id, requires2FA, toEmail: cleanEmail },
      message: 'Verification OTP sent to your email',
    });
  } catch (err) {
    console.error('Request workspace transfer error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to initiate workspace transfer' });
  }
};

export const verifyWorkspaceTransfer = async (req, res) => {
  try {
    await ensureTransferTable();
    const authUserId = getAuthUserId(req);
    const ownerEmail = getUserEmail(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) {
      return res.status(403).json({ success: false, message: 'Only the workspace creator/owner can transfer this workspace' });
    }

    const { transferId, otpCode, tfaCode } = req.body;
    if (!transferId || !otpCode?.trim()) {
      return res.status(400).json({ success: false, message: 'Transfer ID and email OTP code are required' });
    }

    const { rows: [transfer] } = await pool.query(`
      SELECT * FROM workspace_transfers
      WHERE id = $1 AND workspace_id = $2 AND status = 'OTP_PENDING'
      LIMIT 1
    `, [transferId, ws.id]);

    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer request not found or expired' });
    }
    if (!transfer.otp_expires_at || new Date(transfer.otp_expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ success: false, message: 'Email OTP has expired. Please request a new transfer.' });
    }
    if (String(transfer.otp_code).trim() !== String(otpCode).trim()) {
      return res.status(400).json({ success: false, message: 'Invalid email OTP code' });
    }

    const requires2FA = await getUserMfaEnabled(req);
    if (requires2FA) {
      if (!tfaCode?.trim()) {
        return res.status(400).json({ success: false, message: '2FA verification code is required' });
      }
      try {
        await authclient.authed('user/mfa/verify', {
          method: 'POST',
          body: { code: tfaCode.trim() },
          headers: { Authorization: `Bearer ${req.token}` },
        });
      } catch (mfaErr) {
        return res.status(400).json({ success: false, message: mfaErr.message || 'Invalid 2FA verification code' });
      }
    }

    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await pool.query(
      `UPDATE workspace_transfers SET status = 'CANCELLED' WHERE workspace_id = $1 AND status = 'INVITE_PENDING'`,
      [ws.id]
    );

    const { rows: [updated] } = await pool.query(`
      UPDATE workspace_transfers
      SET otp_verified = true, otp_code = NULL, status = 'INVITE_PENDING', invite_token = $1, invite_expires_at = $2
      WHERE id = $3
      RETURNING id, workspace_id, to_email, status, created_at, invite_expires_at
    `, [inviteToken, inviteExpiresAt, transfer.id]);

    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const transferLink = `${origin}/workspaces/verify-transfer?token=${inviteToken}`;
    await emailClient.sendWorkspaceTransferInvitation({
      to: transfer.to_email,
      inviterName: ownerEmail || 'Workspace Owner',
      workspaceName: ws.name,
      transferLink,
    });

    return res.json({
      success: true,
      data: updated,
      message: `Ownership transfer invitation sent to ${transfer.to_email}`,
    });
  } catch (err) {
    console.error('Verify workspace transfer error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to send transfer invitation' });
  }
};

export const cancelWorkspaceTransfer = async (req, res) => {
  try {
    await ensureTransferTable();
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.id, authUserId);
    if (!ws) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ws.is_owner) return res.status(403).json({ success: false, message: 'Only the workspace owner can cancel a transfer' });

    await pool.query(
      `UPDATE workspace_transfers SET status = 'CANCELLED', invite_token = NULL WHERE id = $1 AND workspace_id = $2`,
      [req.params.transferId, ws.id]
    );
    return res.json({ success: true, message: 'Pending ownership transfer cancelled' });
  } catch (err) {
    console.error('Cancel transfer error:', err);
    return res.status(500).json({ success: false, message: 'Failed to cancel transfer' });
  }
};

export const acceptWorkspaceTransfer = async (req, res) => {
  const conn = await pool.connect();
  try {
    await ensureTransferTable();
    const authUserId = getAuthUserId(req);
    const userEmail = getUserEmail(req);
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Transfer token is required' });

    const { rows: [transfer] } = await pool.query(`
      SELECT * FROM workspace_transfers
      WHERE invite_token = $1 AND status = 'INVITE_PENDING' AND invite_expires_at > CURRENT_TIMESTAMP
      LIMIT 1
    `, [token]);

    if (!transfer) {
      return res.status(400).json({ success: false, message: 'Invalid, expired, or already accepted transfer invitation' });
    }

    const emailMatches = userEmail && transfer.to_email && userEmail.trim().toLowerCase() === transfer.to_email.trim().toLowerCase();
    const idMatches = transfer.to_auth_user_id && String(transfer.to_auth_user_id) === String(authUserId);
    if (!emailMatches && !idMatches) {
      return res.status(403).json({
        success: false,
        message: `This ownership transfer invitation was sent to ${transfer.to_email}. Please sign in with that account to accept.`,
      });
    }

    await WorkspaceMemberModel.ensureDefaultRoles(transfer.workspace_id, authUserId);

    await conn.query('BEGIN');

    const { rows: [ownerRole] } = await conn.query(
      `SELECT id FROM roles WHERE workspace_id = $1 AND lower(name) = 'owner' LIMIT 1`,
      [transfer.workspace_id]
    );
    const { rows: [adminRole] } = await conn.query(
      `SELECT id FROM roles WHERE workspace_id = $1 AND lower(name) = 'admin' LIMIT 1`,
      [transfer.workspace_id]
    );

    if (!ownerRole) {
      throw new Error('Owner role not found for workspace');
    }

    // 1. Update workspace owner_auth_user_id
    await conn.query(
      `UPDATE workspaces SET owner_auth_user_id = $1 WHERE id = $2`,
      [authUserId, transfer.workspace_id]
    );

    // 2. Promote recipient in workspace_members (update existing membership if already a member, else insert)
    const { rows: [existingNewOwner] } = await conn.query(`
      SELECT id FROM workspace_members
      WHERE workspace_id = $1
        AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2) OR ($3 <> '' AND lower(email) = lower($3)))
      LIMIT 1
    `, [transfer.workspace_id, String(authUserId), userEmail || transfer.to_email || '']);

    if (existingNewOwner) {
      await conn.query(`
        UPDATE workspace_members
        SET auth_user_id = $1, email = COALESCE($2, email), role_id = $3, status = 'ACTIVE', invite_token = NULL, invite_token_expires_at = NULL
        WHERE id = $4
      `, [authUserId, userEmail || transfer.to_email, ownerRole.id, existingNewOwner.id]);
    } else {
      await conn.query(`
        INSERT INTO workspace_members (workspace_id, auth_user_id, role_id, email, status, joined_at)
        VALUES ($1, $2, $3, $4, 'ACTIVE', CURRENT_TIMESTAMP)
      `, [transfer.workspace_id, authUserId, ownerRole.id, userEmail || transfer.to_email]);
    }

    // 3. Demote previous owner from Owner role to Admin role
    if (adminRole && transfer.from_auth_user_id && String(transfer.from_auth_user_id) !== String(authUserId)) {
      const { rows: [prevOwnerMember] } = await conn.query(`
        SELECT id FROM workspace_members
        WHERE workspace_id = $1 AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2))
        LIMIT 1
      `, [transfer.workspace_id, String(transfer.from_auth_user_id)]);

      if (prevOwnerMember) {
        await conn.query(
          `UPDATE workspace_members SET role_id = $1, status = 'ACTIVE' WHERE id = $2`,
          [adminRole.id, prevOwnerMember.id]
        );
      } else {
        await conn.query(`
          INSERT INTO workspace_members (workspace_id, auth_user_id, role_id, email, status, joined_at)
          VALUES ($1, $2, $3, $4, 'ACTIVE', CURRENT_TIMESTAMP)
        `, [transfer.workspace_id, transfer.from_auth_user_id, adminRole.id, transfer.from_email]);
      }
    }

    // 4. Revoke previous owner's local connector device tokens for this workspace
    if (transfer.from_auth_user_id && String(transfer.from_auth_user_id) !== String(authUserId)) {
      await conn.query(
        `UPDATE devices SET status = 'OFFLINE', device_token = NULL
         WHERE workspace_id = $1 AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)) AND status != 'DELETED'`,
        [transfer.workspace_id, String(transfer.from_auth_user_id)]
      );
    }

    // 5. Mark transfer completed
    await conn.query(
      `UPDATE workspace_transfers SET status = 'COMPLETED', invite_token = NULL, completed_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [transfer.id]
    );

    await conn.query('COMMIT');
    return res.json({
      success: true,
      workspaceId: transfer.workspace_id,
      message: 'Workspace ownership transferred successfully',
    });
  } catch (err) {
    await conn.query('ROLLBACK').catch(() => {});
    console.error('Accept workspace transfer error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to accept workspace transfer' });
  } finally {
    conn.release();
  }
};

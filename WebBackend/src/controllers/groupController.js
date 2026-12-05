import pool from '../config/db.js';
import authclient from '../auth/authClient.js';
import { GroupModel } from '../models/GroupModel.js';
import { logWorkspaceEvent } from '../utils/auditHelper.js';
import {
  assertCapability,
  assertGroupAdminOrWorkspaceAdmin,
  getWorkspaceMemberContext,
  getAuthUserId,
} from '../middleware/workspaceAuth.js';

async function resolveUserByEmailOrId({ authUserId, email, workspaceId, ownerAuthUserId }) {
  if (authUserId) {
    const { rows: [wm] } = await pool.query(`
      SELECT auth_user_id, email, name FROM workspace_members
      WHERE workspace_id = $1 AND auth_user_id = $2
      LIMIT 1
    `, [workspaceId, authUserId]);
    if (wm) return wm;
    if (authUserId === ownerAuthUserId) {
      return { auth_user_id: ownerAuthUserId, email: email || null, name: 'Workspace Owner' };
    }
    if (!email) {
      return { auth_user_id: authUserId, email: null, name: null };
    }
  }

  if (email?.trim()) {
    const cleanEmail = email.trim();
    const { rows: [wm] } = await pool.query(`
      SELECT auth_user_id, email, name FROM workspace_members
      WHERE workspace_id = $1 AND lower(email) = lower($2)
      LIMIT 1
    `, [workspaceId, cleanEmail]);
    if (wm) return wm;

    try {
      const profile = await authclient.authed(`app/users/by-email?email=${encodeURIComponent(cleanEmail)}`, {
        method: 'GET',
      });
      const resolvedId = profile?.data?.id || profile?.data?.user_id || profile?.data?.userId;
      if (resolvedId) {
        return {
          auth_user_id: resolvedId,
          email: profile?.data?.email || cleanEmail,
          name: profile?.data?.name || profile?.data?.username || null,
        };
      }
    } catch (e) {
      console.warn('[Groups] MSPK user lookup fallback for email:', cleanEmail, e.message);
    }

    // Fallback: allow pending/email-keyed group admin or member
    return { auth_user_id: cleanEmail, email: cleanEmail, name: null };
  }

  return null;
}

export const listGroups = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const userEmail = req.user?.email || req.user?.user?.email || '';
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });

    const { rows: [gm] } = await pool.query(`
      SELECT 1 FROM workspace_group_members wgm
      JOIN workspace_groups wg ON wg.id = wgm.group_id
      WHERE wg.workspace_id = $1
        AND (wgm.auth_user_id = $2 OR ($3 <> '' AND lower(wgm.email) = lower($3)))
        AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
      LIMIT 1
    `, [req.params.workspaceId, authUserId, userEmail]);

    const isActiveMember = ctx.member && ctx.member.status === 'ACTIVE' && !ctx.expired;
    if (!ctx.isOwner && !isActiveMember && !gm) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const groups = await GroupModel.listByWorkspace(req.params.workspaceId);
    return res.json({ success: true, data: groups });
  } catch (err) {
    console.error('[Groups] List error:', err);
    return res.status(500).json({ success: false, message: 'Failed to list groups' });
  }
};

export const getGroup = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const userEmail = req.user?.email || req.user?.user?.email || '';
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });

    const { rows: [gm] } = await pool.query(`
      SELECT 1 FROM workspace_group_members wgm
      JOIN workspace_groups wg ON wg.id = wgm.group_id
      WHERE wg.workspace_id = $1
        AND (wgm.auth_user_id = $2 OR ($3 <> '' AND lower(wgm.email) = lower($3)))
        AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
      LIMIT 1
    `, [req.params.workspaceId, authUserId, userEmail]);

    const isActiveMember = ctx.member && ctx.member.status === 'ACTIVE' && !ctx.expired;
    if (!ctx.isOwner && !isActiveMember && !gm) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const group = await GroupModel.getById(req.params.groupId, req.params.workspaceId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    return res.json({ success: true, data: group });
  } catch (err) {
    console.error('[Groups] Get error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load group' });
  }
};

export const createGroup = async (req, res) => {
  try {
    const { name, description, storageLimitBytes, color, adminAuthUserId, adminEmail, parentGroupId } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: 'Group name is required' });
    }

    const limit = storageLimitBytes !== undefined && storageLimitBytes !== null && storageLimitBytes !== ''
      ? parseInt(storageLimitBytes, 10)
      : null;

    let ctx;
    let parentFolderId = null;

    if (parentGroupId) {
      // Nested sub-group: ONLY an active GROUP_ADMIN of parentGroupId can create a sub-group inside it
      const authUserId = getAuthUserId(req);
      const wsCtx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
      if (!wsCtx) return res.status(404).json({ success: false, message: 'Workspace not found' });

      const { rows: [parentGm] } = await pool.query(`
        SELECT 1 FROM workspace_group_members
        WHERE group_id = $1 AND auth_user_id = $2 AND role = 'GROUP_ADMIN'
          AND (expires_at IS NULL OR expires_at > NOW())
        LIMIT 1
      `, [parentGroupId, authUserId]);
      if (!parentGm) {
        return res.status(403).json({
          success: false,
          message: 'Only the Group Admin of the parent group can create a sub-group inside it',
        });
      }
      ctx = { ...wsCtx, isGroupAdmin: true, isWorkspaceAdmin: false };

      const parentGroup = await GroupModel.getById(parentGroupId, req.params.workspaceId);
      if (!parentGroup) {
        return res.status(404).json({ success: false, message: 'Parent group not found' });
      }
      parentFolderId = parentGroup.root_folder_id || null;

      // Enforce parent group's storage pool if limited
      if (limit !== null && parentGroup.storage_limit_bytes !== null && parentGroup.storage_limit_bytes !== undefined) {
        const parentPool = parseInt(parentGroup.storage_limit_bytes, 10);
        if (limit > parentPool) {
          return res.status(400).json({
            success: false,
            message: `Sub-group quota cannot exceed parent group pool (${parentPool} bytes).`,
          });
        }
      }
    } else {
      // Top-level group: Workspace Owner/Admin or direct member with GROUPS_MANAGE
      ctx = await assertCapability(req, res, 'GROUPS_MANAGE');
      if (!ctx) return;
    }

    const group = await GroupModel.create({
      workspaceId: req.params.workspaceId,
      name,
      description: description || null,
      storageLimitBytes: limit,
      color: color || '#3b82f6',
      createdBy: ctx.authUserId,
      parentGroupId: parentGroupId || null,
      parentFolderId,
    });

    // Optionally assign initial Group Admin (by ID or Email — no workspace membership required)
    if (adminAuthUserId || adminEmail?.trim()) {
      const targetUser = await resolveUserByEmailOrId({
        authUserId: adminAuthUserId,
        email: adminEmail,
        workspaceId: req.params.workspaceId,
        ownerAuthUserId: ctx.ws.owner_auth_user_id,
      });
      if (targetUser) {
        await GroupModel.addOrUpdateMember(group.id, {
          authUserId: targetUser.auth_user_id,
          email: targetUser.email,
          name: targetUser.name,
          role: 'GROUP_ADMIN',
          storageLimitBytes: null,
          addedBy: ctx.authUserId,
        });
      }
    }

    const full = await GroupModel.getById(group.id, req.params.workspaceId);
    await logWorkspaceEvent({
      workspaceId: req.params.workspaceId,
      authUserId: ctx.authUserId,
      action: 'CREATE_GROUP',
      itemType: 'group',
      itemId: group.id,
      itemName: group.name,
      details: { parentGroupId: parentGroupId || null, storageLimitBytes: limit },
    });
    return res.status(201).json({ success: true, data: full, message: 'Group created with isolated root folder' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ success: false, message: 'A group with this name already exists in this workspace' });
    }
    console.error('[Groups] Create error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to create group' });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'GROUPS_MANAGE');
    if (!ctx) return;

    const { name, description, storageLimitBytes, color } = req.body;
    const limit = storageLimitBytes !== undefined
      ? (storageLimitBytes === null || storageLimitBytes === '' ? null : parseInt(storageLimitBytes, 10))
      : undefined;

    if (limit !== undefined && limit !== null) {
      const allocated = await GroupModel.getAllocatedMemberBytes(req.params.groupId);
      if (limit < allocated) {
        return res.status(400).json({
          success: false,
          message: `Cannot set group pool below currently allocated member quotas (${allocated} bytes).`,
        });
      }
    }

    const updated = await GroupModel.update(req.params.groupId, req.params.workspaceId, {
      name,
      description,
      storageLimitBytes: limit,
      color,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Group not found' });

    return res.json({ success: true, data: updated, message: 'Group updated' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ success: false, message: 'A group with this name already exists' });
    }
    console.error('[Groups] Update error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update group' });
  }
};

export const deleteGroup = async (req, res) => {
  try {
    const ctx = await assertCapability(req, res, 'GROUPS_MANAGE');
    if (!ctx) return;

    const removed = await GroupModel.remove(req.params.groupId, req.params.workspaceId);
    if (!removed) return res.status(404).json({ success: false, message: 'Group not found' });
    await logWorkspaceEvent({
      workspaceId: req.params.workspaceId,
      authUserId: ctx.authUserId,
      action: 'DELETE_GROUP',
      itemType: 'group',
      itemId: req.params.groupId,
    });
    return res.json({ success: true, message: 'Group deleted' });
  } catch (err) {
    console.error('[Groups] Delete error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete group' });
  }
};

export const addGroupMember = async (req, res) => {
  try {
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const { authUserId, email, role = 'MEMBER', storageLimitBytes, expiresAt } = req.body;
    if (!authUserId && !email) {
      return res.status(400).json({ success: false, message: 'authUserId or email is required' });
    }

    // Only Workspace Admins can assign GROUP_ADMIN
    if (role === 'GROUP_ADMIN' && !ctx.isWorkspaceAdmin) {
      return res.status(403).json({ success: false, message: 'Only Workspace Admins can assign Group Admins' });
    }
    if (!['GROUP_ADMIN', 'MEMBER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid group role' });
    }

    // Resolve target user (workspace member OR external MSPK user by email — no workspace membership required)
    const targetUser = await resolveUserByEmailOrId({
      authUserId,
      email,
      workspaceId: req.params.workspaceId,
      ownerAuthUserId: ctx.ws.owner_auth_user_id,
    });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Could not resolve target user' });
    }

    const limit = storageLimitBytes !== undefined && storageLimitBytes !== null && storageLimitBytes !== ''
      ? parseInt(storageLimitBytes, 10)
      : null;

    // Enforce group storage pool guardrail
    if (limit !== null) {
      const group = await GroupModel.getById(req.params.groupId, req.params.workspaceId);
      if (!group) return res.status(404).json({ success: false, message: 'Group not found' });
      if (group.storage_limit_bytes !== null && group.storage_limit_bytes !== undefined) {
        const poolTotal = parseInt(group.storage_limit_bytes, 10);
        const otherAllocated = await GroupModel.getAllocatedMemberBytes(req.params.groupId, targetUser.auth_user_id);
        if (otherAllocated + limit > poolTotal) {
          return res.status(400).json({
            success: false,
            message: `Exceeds group storage pool. Remaining pool: ${Math.max(0, poolTotal - otherAllocated)} bytes.`,
          });
        }
      }
    }

    const member = await GroupModel.addOrUpdateMember(req.params.groupId, {
      authUserId: targetUser.auth_user_id,
      email: targetUser.email,
      name: targetUser.name,
      role,
      storageLimitBytes: limit,
      addedBy: ctx.authUserId,
      expiresAt: expiresAt || null,
    });

    return res.status(201).json({ success: true, data: member, message: 'Member added to group' });
  } catch (err) {
    console.error('[Groups] Add member error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to add member to group' });
  }
};

export const updateGroupMember = async (req, res) => {
  try {
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const { role, storageLimitBytes, expiresAt } = req.body;
    const { rows: [groupMeta] } = await pool.query('SELECT created_by FROM workspace_groups WHERE id = $1', [req.params.groupId]);
    const isCreator = groupMeta && groupMeta.created_by === ctx.authUserId;

    if (role !== undefined) {
      if (!['GROUP_ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid group role' });
      }
      if (!ctx.isWorkspaceAdmin && !isCreator) {
        return res.status(403).json({ success: false, message: 'Only the Group Creator or Workspace Admin can change group admin role directly' });
      }
    }

    const limit = storageLimitBytes !== undefined
      ? (storageLimitBytes === null || storageLimitBytes === '' ? null : parseInt(storageLimitBytes, 10))
      : undefined;

    if (limit !== undefined && limit !== null) {
      const group = await GroupModel.getById(req.params.groupId, req.params.workspaceId);
      if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

      if (group.storage_limit_bytes !== null && group.storage_limit_bytes !== undefined) {
        const poolTotal = parseInt(group.storage_limit_bytes, 10);
        const otherAllocated = await GroupModel.getAllocatedMemberBytes(req.params.groupId, req.params.authUserId);
        if (otherAllocated + limit > poolTotal) {
          return res.status(400).json({
            success: false,
            message: `Exceeds group storage pool. Remaining pool: ${Math.max(0, poolTotal - otherAllocated)} bytes.`,
          });
        }
      }

      // Downsizing guardrail against live usage
      const { rows: [consumption] } = await pool.query(
        "SELECT COALESCE(SUM(file_size), 0) AS consumed FROM files WHERE workspace_id = $1 AND created_by_auth_user_id = $2 AND status = 'ACTIVE'",
        [req.params.workspaceId, req.params.authUserId]
      );
      const consumed = parseInt(consumption?.consumed || 0, 10);
      if (limit < consumed) {
        return res.status(400).json({
          success: false,
          message: `Cannot lower quota below member's current usage (${consumed} bytes).`,
        });
      }
    }

    const updated = await GroupModel.updateMember(req.params.groupId, req.params.authUserId, {
      role,
      storageLimitBytes: limit,
      expiresAt,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Group member not found' });
    return res.json({ success: true, data: updated, message: 'Group member updated' });
  } catch (err) {
    console.error('[Groups] Update member error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to update group member' });
  }
};

export const removeGroupMember = async (req, res) => {
  try {
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const removed = await GroupModel.removeMember(req.params.groupId, req.params.authUserId);
    if (!removed) return res.status(404).json({ success: false, message: 'Group member not found' });
    return res.json({ success: true, message: 'Member removed from group' });
  } catch (err) {
    console.error('[Groups] Remove member error:', err);
    return res.status(500).json({ success: false, message: 'Failed to remove group member' });
  }
};

async function assertStrictGroupAdmin(req, res, groupId) {
  const authUserId = getAuthUserId(req);
  const { rows: [gm] } = await pool.query(`
    SELECT * FROM workspace_group_members
    WHERE group_id = $1 AND auth_user_id = $2 AND role = 'GROUP_ADMIN'
      AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1
  `, [groupId, authUserId]);
  if (!gm) {
    res.status(403).json({
      success: false,
      message: 'Only the Group Admin of this group can manage its folder/file permissions',
    });
    return null;
  }
  return { authUserId, groupMembership: gm };
}

export const setGroupFolderAcl = async (req, res) => {
  try {
    const ctx = await assertStrictGroupAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const { accessLevel = 'READ', expiresAt = null } = req.body;
    if (!['READ', 'WRITE', 'FULL', 'DENY'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'accessLevel must be READ, WRITE, FULL, or DENY' });
    }

    const row = await GroupModel.setFolderAcl(
      req.params.groupId,
      req.params.folderId,
      accessLevel,
      ctx.authUserId,
      expiresAt
    );
    return res.json({ success: true, data: row, message: 'Group folder permission updated' });
  } catch (err) {
    console.error('[Groups] Set folder ACL error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to set group folder ACL' });
  }
};

export const revokeGroupFolderAcl = async (req, res) => {
  try {
    const ctx = await assertStrictGroupAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    await GroupModel.revokeFolderAcl(req.params.groupId, req.params.folderId);
    return res.json({ success: true, message: 'Group folder permission revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to revoke group folder ACL' });
  }
};

export const setGroupFileAcl = async (req, res) => {
  try {
    const ctx = await assertStrictGroupAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const { accessLevel = 'READ', expiresAt = null } = req.body;
    if (!['READ', 'WRITE', 'FULL', 'DENY'].includes(accessLevel)) {
      return res.status(400).json({ success: false, message: 'accessLevel must be READ, WRITE, FULL, or DENY' });
    }

    const row = await GroupModel.setFileAcl(
      req.params.groupId,
      req.params.fileId,
      accessLevel,
      ctx.authUserId,
      expiresAt
    );
    return res.json({ success: true, data: row, message: 'Group file permission updated' });
  } catch (err) {
    console.error('[Groups] Set file ACL error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to set group file ACL' });
  }
};

export const revokeGroupFileAcl = async (req, res) => {
  try {
    const ctx = await assertStrictGroupAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    await GroupModel.revokeFileAcl(req.params.groupId, req.params.fileId);
    return res.json({ success: true, message: 'Group file permission revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to revoke group file ACL' });
  }
};

// ── Group Admin Change Requests ────────────────────────────────────────────

export const createAdminRequest = async (req, res) => {
  try {
    const ctx = await assertStrictGroupAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    const { rows: [groupMeta] } = await pool.query('SELECT created_by FROM workspace_groups WHERE id = $1', [req.params.groupId]);
    if (groupMeta && groupMeta.created_by === ctx.authUserId) {
      return res.status(400).json({
        success: false,
        message: 'As the group creator, you can change the Group Admin directly without a request',
      });
    }

    const { targetEmail, note } = req.body;
    if (!targetEmail?.trim() || !targetEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid targetEmail is required' });
    }

    const resolved = await resolveUserByEmailOrId({
      email: targetEmail.trim(),
      workspaceId: req.params.workspaceId,
    });

    const request = await GroupModel.createAdminRequest({
      workspaceId: req.params.workspaceId,
      groupId: req.params.groupId,
      requestedBy: ctx.authUserId,
      targetEmail: targetEmail.trim(),
      targetAuthUserId: resolved?.auth_user_id || null,
      note: note || null,
    });

    return res.status(201).json({ success: true, data: request, message: 'Group admin change request submitted to group creator' });
  } catch (err) {
    console.error('[Groups] Create admin request error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to submit admin request' });
  }
};

export const listAdminRequests = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });

    const all = await GroupModel.listAdminRequests(req.params.workspaceId);
    const isWsAdmin = ctx.isOwner || !!ctx.capabilities?.GROUPS_MANAGE;

    const { rows: myAdminGroups } = await pool.query(`
      SELECT group_id FROM workspace_group_members
      WHERE auth_user_id = $1 AND role = 'GROUP_ADMIN'
    `, [authUserId]);
    const myAdminGroupIds = new Set(myAdminGroups.map(g => g.group_id));

    const { rows: createdGroups } = await pool.query(`
      SELECT id FROM workspace_groups WHERE workspace_id = $1 AND created_by = $2
    `, [req.params.workspaceId, authUserId]);
    const myCreatedGroupIds = new Set(createdGroups.map(g => g.id));

    const visible = all.filter(r => {
      if (r.requested_by === authUserId) return true;
      if (myCreatedGroupIds.has(r.group_id)) return true;
      if (!r.parent_group_id && isWsAdmin) return true;
      if (r.parent_group_id && myAdminGroupIds.has(r.parent_group_id)) return true;
      return false;
    });

    return res.json({ success: true, data: visible });
  } catch (err) {
    console.error('[Groups] List admin requests error:', err);
    return res.status(500).json({ success: false, message: 'Failed to list admin requests' });
  }
};

export const reviewAdminRequest = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });

    const reqRow = await GroupModel.getAdminRequestById(req.params.requestId, req.params.workspaceId);
    if (!reqRow) return res.status(404).json({ success: false, message: 'Admin request not found' });
    if (reqRow.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Request already ${reqRow.status.toLowerCase()}` });
    }

    const { rows: [groupMeta] } = await pool.query('SELECT created_by FROM workspace_groups WHERE id = $1', [reqRow.group_id]);
    const isCreator = groupMeta && groupMeta.created_by === authUserId;

    // Verify approver authority: Group Creator, or Parent Group Admin (nested), or Workspace Admin (top-level)
    if (!isCreator) {
      if (reqRow.parent_group_id) {
        const { rows: [parentGm] } = await pool.query(`
          SELECT 1 FROM workspace_group_members
          WHERE group_id = $1 AND auth_user_id = $2 AND role = 'GROUP_ADMIN'
        `, [reqRow.parent_group_id, authUserId]);
        if (!parentGm) {
          return res.status(403).json({ success: false, message: 'Only the group creator or parent group admin can review this request' });
        }
      } else if (!ctx.isOwner && !ctx.capabilities?.GROUPS_MANAGE) {
        return res.status(403).json({ success: false, message: 'Only the group creator or workspace admin can review this request' });
      }
    }

    const { action, note } = req.body;
    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be APPROVE or REJECT' });
    }

    if (action === 'APPROVE') {
      const resolved = await resolveUserByEmailOrId({
        email: reqRow.target_email,
        workspaceId: req.params.workspaceId,
        ownerAuthUserId: ctx.ws.owner_auth_user_id,
      });

      await GroupModel.addOrUpdateMember(reqRow.group_id, {
        authUserId: resolved.auth_user_id,
        email: resolved.email || reqRow.target_email,
        name: resolved.name,
        role: 'GROUP_ADMIN',
        storageLimitBytes: null,
        addedBy: authUserId,
      });

      const updated = await GroupModel.updateAdminRequestStatus(reqRow.id, {
        status: 'APPROVED',
        reviewedBy: authUserId,
        note: note || null,
        targetAuthUserId: resolved.auth_user_id,
      });

      await logWorkspaceEvent({
        workspaceId: req.params.workspaceId,
        authUserId,
        action: 'GROUP_ADMIN_REQUEST_APPROVED',
        itemType: 'group',
        itemId: reqRow.group_id,
        itemName: reqRow.group_name,
        details: { targetEmail: reqRow.target_email },
      });

      return res.json({ success: true, data: updated, message: 'Group admin request approved' });
    }

    const updated = await GroupModel.updateAdminRequestStatus(reqRow.id, {
      status: 'REJECTED',
      reviewedBy: authUserId,
      note: note || null,
    });
    return res.json({ success: true, data: updated, message: 'Group admin request rejected' });
  } catch (err) {
    console.error('[Groups] Review admin request error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to review admin request' });
  }
};

import pool from '../config/db.js';
import { GroupModel } from '../models/GroupModel.js';
import {
  assertCapability,
  assertGroupAdminOrWorkspaceAdmin,
  getWorkspaceMemberContext,
  getAuthUserId,
} from '../middleware/workspaceAuth.js';

export const listGroups = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ctx.isOwner && (!ctx.member || ctx.member.status !== 'ACTIVE' || ctx.expired)) {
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
    const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
    if (!ctx) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!ctx.isOwner && (!ctx.member || ctx.member.status !== 'ACTIVE' || ctx.expired)) {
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
    const ctx = await assertCapability(req, res, 'GROUPS_MANAGE');
    if (!ctx) return;

    const { name, description, storageLimitBytes, color, adminAuthUserId } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: 'Group name is required' });
    }

    const limit = storageLimitBytes !== undefined && storageLimitBytes !== null && storageLimitBytes !== ''
      ? parseInt(storageLimitBytes, 10)
      : null;

    const group = await GroupModel.create({
      workspaceId: req.params.workspaceId,
      name,
      description: description || null,
      storageLimitBytes: limit,
      color: color || '#3b82f6',
      createdBy: ctx.authUserId,
    });

    // Optionally assign initial Group Admin
    if (adminAuthUserId) {
      const { rows: [wm] } = await pool.query(`
        SELECT auth_user_id, email, name FROM workspace_members
        WHERE workspace_id = $1 AND auth_user_id = $2
        LIMIT 1
      `, [req.params.workspaceId, adminAuthUserId]);

      await GroupModel.addOrUpdateMember(group.id, {
        authUserId: adminAuthUserId,
        email: wm?.email || null,
        name: wm?.name || null,
        role: 'GROUP_ADMIN',
        storageLimitBytes: null,
        addedBy: ctx.authUserId,
      });
    }

    const full = await GroupModel.getById(group.id, req.params.workspaceId);
    return res.status(201).json({ success: true, data: full, message: 'Group created' });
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

    // Resolve target user within workspace_members or workspace owner
    let targetUser = null;
    if (authUserId) {
      const { rows: [wm] } = await pool.query(`
        SELECT auth_user_id, email, name FROM workspace_members
        WHERE workspace_id = $1 AND auth_user_id = $2
        LIMIT 1
      `, [req.params.workspaceId, authUserId]);
      targetUser = wm;
    } else if (email) {
      const { rows: [wm] } = await pool.query(`
        SELECT auth_user_id, email, name FROM workspace_members
        WHERE workspace_id = $1 AND lower(email) = lower($2)
        LIMIT 1
      `, [req.params.workspaceId, email.trim()]);
      targetUser = wm;
    }

    if (!targetUser) {
      // Check if target is the workspace owner
      if (authUserId && authUserId === ctx.ws.owner_auth_user_id) {
        targetUser = { auth_user_id: ctx.ws.owner_auth_user_id, email: null, name: 'Workspace Owner' };
      } else {
        return res.status(404).json({
          success: false,
          message: 'User must be a member of this workspace before joining a group',
        });
      }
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
    if (role !== undefined) {
      if (!['GROUP_ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid group role' });
      }
      if (!ctx.isWorkspaceAdmin) {
        return res.status(403).json({ success: false, message: 'Only Workspace Admins can change group admin role' });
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

export const setGroupFolderAcl = async (req, res) => {
  try {
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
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
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    await GroupModel.revokeFolderAcl(req.params.groupId, req.params.folderId);
    return res.json({ success: true, message: 'Group folder permission revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to revoke group folder ACL' });
  }
};

export const setGroupFileAcl = async (req, res) => {
  try {
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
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
    const ctx = await assertGroupAdminOrWorkspaceAdmin(req, res, req.params.groupId);
    if (!ctx) return;

    await GroupModel.revokeFileAcl(req.params.groupId, req.params.fileId);
    return res.json({ success: true, message: 'Group file permission revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to revoke group file ACL' });
  }
};

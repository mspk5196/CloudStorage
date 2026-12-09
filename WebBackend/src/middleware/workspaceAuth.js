import pool from '../config/db.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';

export const ALL_CAPABILITIES = [
  'FILES_UPLOAD',
  'FILES_DELETE',
  'FILES_SHARE_EXTERNAL',
  'FOLDERS_CREATE',
  'MEMBERS_VIEW',
  'MEMBERS_MANAGE',
  'MEMBERS_INVITE',
  'GROUPS_MANAGE',
  'DEVICES_VIEW',
  'AUDIT_VIEW',
  'WORKSPACE_SETTINGS',
  'WORKSPACE_DELETE',
];

export const ROLE_PRESETS = {
  Owner: {
    FILES_UPLOAD: true,
    FILES_DELETE: true,
    FILES_SHARE_EXTERNAL: true,
    FOLDERS_CREATE: true,
    MEMBERS_VIEW: true,
    MEMBERS_MANAGE: true,
    MEMBERS_INVITE: true,
    GROUPS_MANAGE: true,
    DEVICES_VIEW: true,
    AUDIT_VIEW: true,
    WORKSPACE_SETTINGS: true,
    WORKSPACE_DELETE: true,
  },
  Admin: {
    FILES_UPLOAD: true,
    FILES_DELETE: true,
    FILES_SHARE_EXTERNAL: true,
    FOLDERS_CREATE: true,
    MEMBERS_VIEW: true,
    MEMBERS_MANAGE: true,
    MEMBERS_INVITE: true,
    GROUPS_MANAGE: true,
    DEVICES_VIEW: true,
    AUDIT_VIEW: true,
    WORKSPACE_SETTINGS: true,
    WORKSPACE_DELETE: false,
  },
  Editor: {
    FILES_UPLOAD: true,
    FILES_DELETE: false,
    FILES_SHARE_EXTERNAL: true,
    FOLDERS_CREATE: true,
    MEMBERS_VIEW: true,
    MEMBERS_MANAGE: false,
    MEMBERS_INVITE: false,
    GROUPS_MANAGE: false,
    DEVICES_VIEW: true,
    AUDIT_VIEW: false,
    WORKSPACE_SETTINGS: false,
    WORKSPACE_DELETE: false,
  },
  Viewer: {
    FILES_UPLOAD: false,
    FILES_DELETE: false,
    FILES_SHARE_EXTERNAL: false,
    FOLDERS_CREATE: false,
    MEMBERS_VIEW: true,
    MEMBERS_MANAGE: false,
    MEMBERS_INVITE: false,
    GROUPS_MANAGE: false,
    DEVICES_VIEW: true,
    AUDIT_VIEW: false,
    WORKSPACE_SETTINGS: false,
    WORKSPACE_DELETE: false,
  },
  Restricted: {
    FILES_UPLOAD: false,
    FILES_DELETE: false,
    FILES_SHARE_EXTERNAL: false,
    FOLDERS_CREATE: false,
    MEMBERS_VIEW: false,
    MEMBERS_MANAGE: false,
    MEMBERS_INVITE: false,
    GROUPS_MANAGE: false,
    DEVICES_VIEW: false,
    AUDIT_VIEW: false,
    WORKSPACE_SETTINGS: false,
    WORKSPACE_DELETE: false,
  },
};

export function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

export function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
}

export function resolveRoleCapabilities(roleName, capabilitiesJson) {
  if (capabilitiesJson && typeof capabilitiesJson === 'object') {
    return capabilitiesJson;
  }
  const lower = (roleName || '').toLowerCase();
  if (lower.includes('owner')) return ROLE_PRESETS.Owner;
  if (lower.includes('admin')) return ROLE_PRESETS.Admin;
  if (lower.includes('editor')) return ROLE_PRESETS.Editor;
  if (lower.includes('viewer')) return ROLE_PRESETS.Viewer;
  if (lower.includes('restricted')) return ROLE_PRESETS.Restricted;
  // Legacy "Member" default
  return {
    ...ROLE_PRESETS.Viewer,
    FILES_UPLOAD: false,
    FOLDERS_CREATE: false,
  };
}

/**
 * Fetch workspace + requester's membership + effective capabilities.
 */
export async function getWorkspaceMemberContext(workspaceId, authUserId) {
  const ws = await WorkspaceModel.getById(workspaceId, authUserId);
  if (!ws) return null;

  if (ws.is_owner) {
    return {
      ws,
      authUserId,
      isOwner: true,
      member: null,
      capabilities: ROLE_PRESETS.Owner,
    };
  }

  const { rows: [member] } = await pool.query(`
    SELECT wm.*, r.name AS role_name, r.capabilities AS role_capabilities
    FROM workspace_members wm
    JOIN roles r ON r.id = wm.role_id
    WHERE wm.workspace_id = $1 AND (wm.auth_user_id = $2 OR lower(wm.auth_user_id) = lower($2))
    LIMIT 1
  `, [workspaceId, String(authUserId || '')]);

  if (!member || member.status !== 'ACTIVE') {
    return { ws, authUserId, isOwner: false, member: member || null, capabilities: {} };
  }

  if (member.expires_at && new Date(member.expires_at).getTime() <= Date.now()) {
    return { ws, authUserId, isOwner: false, member, expired: true, capabilities: {} };
  }

  let parsedCaps = member.role_capabilities;
  if (typeof parsedCaps === 'string') {
    try { parsedCaps = JSON.parse(parsedCaps); } catch (_) { parsedCaps = null; }
  }
  const capabilities = resolveRoleCapabilities(member.role_name, parsedCaps);
  return { ws, authUserId, isOwner: false, member, capabilities };
}

/**
 * Verify requester is workspace owner OR has the required capability.
 */
export async function assertCapability(req, res, capability) {
  const authUserId = getAuthUserId(req);
  const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
  if (!ctx) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return null;
  }
  if (ctx.isOwner) return ctx;

  if (ctx.expired) {
    res.status(403).json({ success: false, message: 'Your workspace membership has expired' });
    return null;
  }

  if (!ctx.capabilities?.[capability]) {
    res.status(403).json({
      success: false,
      message: `Missing required permission: ${capability}`,
    });
    return null;
  }

  return ctx;
}

/**
 * Verify requester is workspace owner/GROUPS_MANAGE admin OR GROUP_ADMIN of the given groupId.
 */
export async function assertGroupAdminOrWorkspaceAdmin(req, res, groupId) {
  const authUserId = getAuthUserId(req);
  const workspaceId = req.params.workspaceId;
  const ctx = await getWorkspaceMemberContext(workspaceId, authUserId);
  if (!ctx) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return null;
  }

  if (ctx.isOwner || ctx.capabilities?.GROUPS_MANAGE) {
    return { ...ctx, isGroupAdmin: true, isWorkspaceAdmin: true };
  }

  const { rows: [gm] } = await pool.query(`
    SELECT * FROM workspace_group_members
    WHERE group_id = $1 AND auth_user_id = $2 AND role = 'GROUP_ADMIN'
      AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1
  `, [groupId, authUserId]);

  if (!gm) {
    res.status(403).json({
      success: false,
      message: 'Only Workspace Admins or this Group Admin can manage this group',
    });
    return null;
  }

  return { ...ctx, isGroupAdmin: true, isWorkspaceAdmin: false, groupMembership: gm };
}

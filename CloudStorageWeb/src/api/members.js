import api from './auth.js';

export const membersApi = {
  /** Add a member by email */
  add: (workspaceId, email, roleId = null) =>
    api.post(`/workspaces/${workspaceId}/members`, { email, roleId }),

  /** Remove a member */
  remove: (workspaceId, authUserId) =>
    api.delete(`/workspaces/${workspaceId}/members/${authUserId}`),

  /** Change a member's role */
  changeRole: (workspaceId, authUserId, roleId) =>
    api.patch(`/workspaces/${workspaceId}/members/${authUserId}/role`, { roleId }),

  /** Get all roles in a workspace */
  getRoles: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/members/roles`),
};

export const aclApi = {
  /** Get ACL for a folder */
  getForFolder: (workspaceId, folderId) =>
    api.get(`/workspaces/${workspaceId}/acl/${folderId}`),

  /** Set member access (accessLevel: 'READ'|'WRITE'|'FULL', storageLimitBytes?) */
  setAccess: (workspaceId, folderId, authUserId, accessLevel, storageLimitBytes = null) =>
    api.put(`/workspaces/${workspaceId}/acl/${folderId}/${authUserId}`, {
      accessLevel,
      storageLimitBytes,
    }),

  /** Revoke member access */
  revokeAccess: (workspaceId, folderId, authUserId) =>
    api.delete(`/workspaces/${workspaceId}/acl/${folderId}/${authUserId}`),
};

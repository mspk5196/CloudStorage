import api from './auth.js';

export const membersApi = {
  /** Add a member by email */
  add: (workspaceId, email, roleId = null, storageLimitBytes = null, expiresAt = null) =>
    api.post(`/workspaces/${workspaceId}/members`, { email, roleId, storageLimitBytes, expiresAt }),

  /** Resend pending invite */
  resendInvite: (workspaceId, authUserId) =>
    api.post(`/workspaces/${workspaceId}/members/${authUserId}/resend-invite`),

  /** Revoke pending invite */
  revokeInvite: (workspaceId, authUserId) =>
    api.delete(`/workspaces/${workspaceId}/members/invitations/${authUserId}`),

  /** Remove a member */
  remove: (workspaceId, authUserId) =>
    api.delete(`/workspaces/${workspaceId}/members/${authUserId}`),

  /** Change a member's role */
  changeRole: (workspaceId, authUserId, roleId) =>
    api.patch(`/workspaces/${workspaceId}/members/${authUserId}/role`, { roleId }),

  /** Change a member's storage limit */
  updateStorageLimit: (workspaceId, authUserId, storageLimitBytes) =>
    api.patch(`/workspaces/${workspaceId}/members/${authUserId}/storage-limit`, { storageLimitBytes }),

  /** Bulk update file/folder permissions */
  updatePermissionsBulk: (workspaceId, authUserId, permissions) =>
    api.post(`/workspaces/${workspaceId}/members/${authUserId}/permissions/bulk`, { permissions }),

  /** Get all file/folder permissions for a specific member */
  getPermissions: (workspaceId, authUserId) =>
    api.get(`/workspaces/${workspaceId}/members/${authUserId}/permissions`),

  /** Revoke a specific file/folder permission for a member */
  revokePermission: (workspaceId, authUserId, type, itemId) =>
    api.delete(`/workspaces/${workspaceId}/members/${authUserId}/permissions/${type}/${itemId}`),

  /** Get all roles in a workspace */
  getRoles: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/members/roles`),

  /** Create custom role */
  createRole: (workspaceId, data) =>
    api.post(`/workspaces/${workspaceId}/members/roles`, data),

  /** Update custom role */
  updateRole: (workspaceId, roleId, data) =>
    api.patch(`/workspaces/${workspaceId}/members/roles/${roleId}`, data),

  /** Delete custom role */
  deleteRole: (workspaceId, roleId) =>
    api.delete(`/workspaces/${workspaceId}/members/roles/${roleId}`),
};

export const groupsApi = {
  list: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/groups`),

  get: (workspaceId, groupId) =>
    api.get(`/workspaces/${workspaceId}/groups/${groupId}`),

  create: (workspaceId, data) =>
    api.post(`/workspaces/${workspaceId}/groups`, data),

  update: (workspaceId, groupId, data) =>
    api.patch(`/workspaces/${workspaceId}/groups/${groupId}`, data),

  remove: (workspaceId, groupId) =>
    api.delete(`/workspaces/${workspaceId}/groups/${groupId}`),

  addMember: (workspaceId, groupId, data) =>
    api.post(`/workspaces/${workspaceId}/groups/${groupId}/members`, data),

  updateMember: (workspaceId, groupId, authUserId, data) =>
    api.patch(`/workspaces/${workspaceId}/groups/${groupId}/members/${authUserId}`, data),

  removeMember: (workspaceId, groupId, authUserId) =>
    api.delete(`/workspaces/${workspaceId}/groups/${groupId}/members/${authUserId}`),

  setFolderAcl: (workspaceId, groupId, folderId, accessLevel, expiresAt = null) =>
    api.post(`/workspaces/${workspaceId}/groups/${groupId}/acl/folder/${folderId}`, { accessLevel, expiresAt }),

  revokeFolderAcl: (workspaceId, groupId, folderId) =>
    api.delete(`/workspaces/${workspaceId}/groups/${groupId}/acl/folder/${folderId}`),

  setFileAcl: (workspaceId, groupId, fileId, accessLevel, expiresAt = null) =>
    api.post(`/workspaces/${workspaceId}/groups/${groupId}/acl/file/${fileId}`, { accessLevel, expiresAt }),

  revokeFileAcl: (workspaceId, groupId, fileId) =>
    api.delete(`/workspaces/${workspaceId}/groups/${groupId}/acl/file/${fileId}`),

  createAdminRequest: (workspaceId, groupId, data) =>
    api.post(`/workspaces/${workspaceId}/groups/${groupId}/admin-requests`, data),

  listAdminRequests: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/groups/admin-requests`),

  reviewAdminRequest: (workspaceId, requestId, action, note = null) =>
    api.post(`/workspaces/${workspaceId}/groups/admin-requests/${requestId}/review`, { action, note }),
};

export const aclApi = {
  // ===== FOLDER ACL =====
  /** Get ACL entries + linkInfo for a folder */
  getForFolder: (workspaceId, folderId) =>
    api.get(`/workspaces/${workspaceId}/acl/${folderId}`),

  /** Share a folder with an email address (no workspace membership needed) */
  shareFolder: (workspaceId, folderId, email, accessLevel) =>
    api.post(`/workspaces/${workspaceId}/acl/${folderId}/share`, { email, accessLevel }),

  /** Update an ACL entry by its ID */
  updateFolderEntry: (workspaceId, folderId, aclId, accessLevel, storageLimitBytes = null) =>
    api.put(`/workspaces/${workspaceId}/acl/${folderId}/${aclId}`, { accessLevel, storageLimitBytes }),

  /** Revoke an ACL entry by its ID */
  revokeFolder: (workspaceId, folderId, aclId) =>
    api.delete(`/workspaces/${workspaceId}/acl/${folderId}/${aclId}`),

  /** Configure link sharing for a folder */
  setFolderLinkSharing: (workspaceId, folderId, enabled, accessLevel) =>
    api.post(`/workspaces/${workspaceId}/acl/${folderId}/link`, { enabled, accessLevel }),

  // ===== FILE ACL =====
  /** Get ACL entries + linkInfo for a file */
  getForFile: (workspaceId, fileId) =>
    api.get(`/workspaces/${workspaceId}/acl/file/${fileId}`),

  /** Share a file with an email address (no workspace membership needed) */
  shareFile: (workspaceId, fileId, email, accessLevel) =>
    api.post(`/workspaces/${workspaceId}/acl/file/${fileId}/share`, { email, accessLevel }),

  /** Update a file ACL entry by its ID */
  updateFileEntry: (workspaceId, fileId, aclId, accessLevel) =>
    api.put(`/workspaces/${workspaceId}/acl/file/${fileId}/${aclId}`, { accessLevel }),

  /** Revoke a file ACL entry by its ID */
  revokeFile: (workspaceId, fileId, aclId) =>
    api.delete(`/workspaces/${workspaceId}/acl/file/${fileId}/${aclId}`),

  /** Configure link sharing for a file */
  setFileLinkSharing: (workspaceId, fileId, enabled, accessLevel) =>
    api.post(`/workspaces/${workspaceId}/acl/file/${fileId}/link`, { enabled, accessLevel }),

  /** Configure link sharing helper for either folder or file */
  updateLinkAccess: (workspaceId, itemType, itemId, enabled, accessLevel) =>
    itemType === 'folder'
      ? api.post(`/workspaces/${workspaceId}/acl/${itemId}/link`, { enabled, accessLevel })
      : api.post(`/workspaces/${workspaceId}/acl/file/${itemId}/link`, { enabled, accessLevel }),
};

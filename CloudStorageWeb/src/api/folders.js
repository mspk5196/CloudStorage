import api from './auth.js';

export const foldersApi = {
  /** List all folders in a workspace */
  getByWorkspace: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/folders`),

  /** Create a folder */
  create: (workspaceId, { name, parentFolderId = null, deviceId = null }) =>
    api.post(`/workspaces/${workspaceId}/folders`, { name, parentFolderId, deviceId }),

  /** Rename a folder */
  rename: (workspaceId, folderId, name) =>
    api.patch(`/workspaces/${workspaceId}/folders/${folderId}`, { name }),

  /** Delete a folder (cascades) */
  delete: (workspaceId, folderId) =>
    api.delete(`/workspaces/${workspaceId}/folders/${folderId}`),
};

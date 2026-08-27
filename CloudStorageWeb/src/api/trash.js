import api from './auth.js';

/**
 * Trash / Restore API
 * Backend endpoints (see WebBackend/src/routes/fileRoutes.js):
 *   GET    /api/files/workspace/:workspaceId/trash
 *   POST   /api/files/workspace/:workspaceId/trash/empty?all=true|false
 *   POST   /api/files/workspace/:workspaceId/trash/files/:fileId/restore
 *   DELETE /api/files/workspace/:workspaceId/trash/files/:fileId
 *   POST   /api/files/workspace/:workspaceId/trash/folders/:folderId/restore
 *   DELETE /api/files/workspace/:workspaceId/trash/folders/:folderId
 */
export const trashApi = {
  list(workspaceId) {
    return api.get(`/files/workspace/${workspaceId}/trash`);
  },
  empty(workspaceId, all = true) {
    return api.post(`/files/workspace/${workspaceId}/trash/empty?all=${all}`);
  },
  restoreFile(workspaceId, fileId) {
    return api.post(`/files/workspace/${workspaceId}/trash/files/${fileId}/restore`);
  },
  purgeFile(workspaceId, fileId) {
    return api.delete(`/files/workspace/${workspaceId}/trash/files/${fileId}`);
  },
  restoreFolder(workspaceId, folderId) {
    return api.post(`/files/workspace/${workspaceId}/trash/folders/${folderId}/restore`);
  },
  purgeFolder(workspaceId, folderId) {
    return api.delete(`/files/workspace/${workspaceId}/trash/folders/${folderId}`);
  },
};

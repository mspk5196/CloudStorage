import api from './auth.js';

export const filesApi = {
  /**
   * List files in a workspace, optionally filtered by folder.
   * @param {string|number} workspaceId
   * @param {object} opts
   * @param {number|null} opts.folderId
   * @param {number} opts.limit
   * @param {number} opts.offset
   */
  getByWorkspace(workspaceId, { folderId = null, limit = 100, offset = 0 } = {}) {
    const params = new URLSearchParams({ limit, offset });
    if (folderId != null) params.set('folderId', folderId);
    return api.get(`/files/workspace/${workspaceId}?${params}`);
  },

  /**
   * Get a single file record by ID.
   * @param {string|number} fileId
   * @param {string|number} workspaceId
   */
  getById(fileId, workspaceId) {
    return api.get(`/files/${fileId}?workspaceId=${workspaceId}`);
  },
};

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

  /** Upload a file */
  upload(workspaceId, file, folderId, deviceId) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folderId', folderId || '');
    formData.append('deviceId', deviceId);
    return api.post(`/files/workspace/${workspaceId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  /** Download a file */
  async download(workspaceId, fileId, fileName) {
    const res = await api.get(`/files/workspace/${workspaceId}/${fileId}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },

  /** Delete a file */
  delete(workspaceId, fileId) {
    return api.delete(`/files/workspace/${workspaceId}/${fileId}`);
  },

  /** Rename a file */
  rename(workspaceId, fileId, name) {
    return api.patch(`/files/workspace/${workspaceId}/${fileId}`, { name });
  }
};

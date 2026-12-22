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
   * Search files in a workspace by name/path substring.
   * @param {string|number} workspaceId
   * @param {string} query
   */
  search(workspaceId, query, { limit = 50, offset = 0 } = {}) {
    const params = new URLSearchParams({ q: query, limit, offset });
    return api.get(`/files/workspace/${workspaceId}/search?${params}`);
  },

  /**
   * Get a single file record by ID.
   * @param {string|number} fileId
   * @param {string|number} workspaceId
   */
  getById(fileId, workspaceId) {
    return api.get(`/files/${fileId}?workspaceId=${workspaceId}`);
  },

  /** Upload multiple files */
  upload(workspaceId, filesArray, folderId, deviceId, onUploadProgress, signal, batchId = null) {
    const formData = new FormData();
    filesArray.forEach(f => formData.append('files', f));
    if (folderId != null && folderId !== '' && folderId !== 'undefined') {
      formData.append('folderId', folderId);
    }
    if (deviceId != null && deviceId !== '' && deviceId !== 'undefined') {
      formData.append('deviceId', deviceId);
    }
    if (batchId) {
      formData.append('batchId', batchId);
    }
    return api.post(`/files/workspace/${workspaceId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
      signal
    });
  },

  /** Fetch the raw blob for a file (useful for viewing inline or thumbnails) */
  async getFileBlob(workspaceId, fileId, signal, opts = {}) {
    const thumbQuery = opts?.thumbnail ? '&thumbnail=true' : '';
    const res = await api.get(`/files/workspace/${workspaceId}/${fileId}/download?inline=true${thumbQuery}`, {
      responseType: 'blob',
      signal
    });
    return res.data;
  },

  /** Download a file */
  async download(workspaceId, fileId, fileName, fileExtension, onDownloadProgress, signal) {
    let downloadName = fileName || 'download';
    if (fileExtension) {
      const extStr = fileExtension.replace(/^\./, '');
      if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
        downloadName = `${downloadName}.${extStr}`;
      }
    }
    const res = await api.get(`/files/workspace/${workspaceId}/${fileId}/download`, {
      responseType: 'blob',
      onDownloadProgress,
      signal
    });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', downloadName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  },

  /** Delete a file */
  delete(workspaceId, fileId) {
    return api.delete(`/files/workspace/${workspaceId}/${fileId}`);
  },

  /** Rename a file */
  rename(workspaceId, fileId, name) {
    return api.patch(`/files/workspace/${workspaceId}/${fileId}`, { name });
  },

  /** Move a file */
  move(workspaceId, fileId, targetFolderId) {
    return api.post(`/files/workspace/${workspaceId}/${fileId}/move`, { targetFolderId });
  },

  /** Copy a file */
  copy(workspaceId, fileId, targetFolderId) {
    return api.post(`/files/workspace/${workspaceId}/${fileId}/copy`, { targetFolderId });
  }
};

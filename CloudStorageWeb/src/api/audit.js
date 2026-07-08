import api from './auth.js';

export const auditApi = {
  getLogs: (workspaceId, { limit = 50, offset = 0 } = {}) =>
    api.get(`/workspaces/${workspaceId}/audit-logs`, { params: { limit, offset } }),
};

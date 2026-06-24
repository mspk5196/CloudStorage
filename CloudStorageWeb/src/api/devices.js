/**
 * api/devices.js
 * Device API calls — Phase 2 backend.
 * All requests include JWT via axios interceptor in api/auth.js.
 */
import api from './auth.js';

export const devicesApi = {
  getAll:    (workspaceId) => api.get(`/workspaces/${workspaceId}/devices`),
  register:  (data)        => api.post('/devices', data),
  getOne:    (id)          => api.get(`/devices/${id}`),
  delete:    (id)          => api.delete(`/devices/${id}`),
};

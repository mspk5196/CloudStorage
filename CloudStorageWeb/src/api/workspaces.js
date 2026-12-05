/**
 * api/workspaces.js
 * Workspace API calls — to be implemented in Phase 1 backend.
 * All requests include JWT via axios interceptor in api/auth.js.
 */
import api from './auth.js';

export const workspacesApi = {
  getAll:  ()       => api.get('/workspaces'),
  create:  (data)   => api.post('/workspaces', data),
  getOne:  (id)     => api.get(`/workspaces/${id}`),
  update:  (id, d)  => api.patch(`/workspaces/${id}`, d),
  updatePolicies: (id, policies) => api.patch(`/workspaces/${id}/policies`, policies),
  delete:  (id)     => api.delete(`/workspaces/${id}`),
  requestDelete: (id) => api.post(`/workspaces/${id}/delete-request`),
  confirmDelete: (id, code) => api.post(`/workspaces/${id}/delete-confirm`, { code }),

  // Members
  getMembers:   (id)          => api.get(`/workspaces/${id}/members`),
  inviteMember: (id, payload) => api.post(`/workspaces/${id}/invitations`, payload),
  removeMember: (id, userId)  => api.delete(`/workspaces/${id}/members/${userId}`),
  verifyInvite: (token)       => api.post('/workspaces/verify-invite', { token }),
};

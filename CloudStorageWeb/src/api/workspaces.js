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
  delete:  (id)     => api.delete(`/workspaces/${id}`),
  requestDelete: (id) => api.post(`/workspaces/${id}/delete-request`),
  confirmDelete: (id, code) => api.post(`/workspaces/${id}/delete-confirm`, { code }),

  // Ownership Transfer
  getPendingTransfer: (id) => api.get(`/workspaces/${id}/transfer/pending`),
  requestTransfer: (id, targetEmail) => api.post(`/workspaces/${id}/transfer/request`, { targetEmail }),
  verifyTransfer: (id, payload) => api.post(`/workspaces/${id}/transfer/verify`, payload),
  cancelTransfer: (id, transferId) => api.delete(`/workspaces/${id}/transfer/${transferId}`),
  acceptTransfer: (token) => api.post('/workspaces/verify-transfer', { token }),

  // Members
  getMembers:   (id)          => api.get(`/workspaces/${id}/members`),
  inviteMember: (id, payload) => api.post(`/workspaces/${id}/invitations`, payload),
  removeMember: (id, userId)  => api.delete(`/workspaces/${id}/members/${userId}`),
  verifyInvite: (token)       => api.post('/workspaces/verify-invite', { token }),
};

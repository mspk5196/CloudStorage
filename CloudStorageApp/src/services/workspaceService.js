import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const workspaceService = {
    // Fetch user workspaces from PostgreSQL DB via WebBackend
    getWorkspaces: async () => {
        const response = await fetchWithAuth(`${API_URL}/workspaces`);
        if (!response.ok) {
            throw new Error('Failed to fetch workspaces from server');
        }
        const res = await response.json();
        return res.data || res;
    },

    // Create a new workspace in PostgreSQL DB
    createWorkspace: async (name, description = '') => {
        const response = await fetchWithAuth(`${API_URL}/workspaces`, {
            method: 'POST',
            body: JSON.stringify({ name, description }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to create workspace');
        }
        return res.data || res;
    },

    // Get workspace details by ID
    getWorkspaceById: async (id) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${id}`);
        if (!response.ok) {
            throw new Error('Failed to fetch workspace details');
        }
        const res = await response.json();
        return res.data || res;
    },

    // Delete workspace with security verification (mirroring web flow)
    requestDeleteWorkspace: async (id) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${id}/delete-request`, {
            method: 'POST',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to send security code');
        }
        return res;
    },

    confirmDeleteWorkspace: async (id, code) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${id}/delete-confirm`, {
            method: 'POST',
            body: JSON.stringify({ code }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete workspace');
        }
        return res;
    },

    deleteWorkspace: async (id) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${id}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete workspace');
        }
        return res;
    },

    // Update workspace name and description
    updateWorkspace: async (id, name, description = '') => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ name, description }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update workspace');
        }
        return res.data || res;
    },

    // Get workspace members
    getMembers: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members`);
        if (!response.ok) {
            return [];
        }
        const res = await response.json();
        return res.data || res || [];
    },

    // Add / invite member by email
    addMember: async (workspaceId, email, roleId = null, storageLimitBytes = null) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members`, {
            method: 'POST',
            body: JSON.stringify({ email, roleId, storageLimitBytes }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to add member to workspace');
        }
        return res.data || res;
    },

    // Remove member
    removeMember: async (workspaceId, authUserId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to remove member');
        }
        return res;
    },

    // Change member role
    changeMemberRole: async (workspaceId, authUserId, roleId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ roleId }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to change role');
        }
        return res;
    },

    // Get workspace devices
    getWorkspaceDevices: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/devices/workspace/${workspaceId}`);
        if (!response.ok) return [];
        const res = await response.json();
        return res.data || res || [];
    },

    // Get workspace roles
    getRoles: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/roles`);
        if (!response.ok) return [];
        const res = await response.json();
        return res.data || [];
    },

    createRole: async (workspaceId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/roles`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to create role');
        }
        return res.data || res;
    },

    updateRole: async (workspaceId, roleId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/roles/${roleId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update role');
        }
        return res.data || res;
    },

    deleteRole: async (workspaceId, roleId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/roles/${roleId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete role');
        }
        return res;
    },

    // Update member storage limit
    updateStorageLimit: async (workspaceId, authUserId, storageLimitBytes) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}/storage-limit`, {
            method: 'PATCH',
            body: JSON.stringify({ storageLimitBytes }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update storage limit');
        }
        return res;
    },

    // Resend pending invite
    resendInvite: async (workspaceId, authUserId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}/resend-invite`, {
            method: 'POST',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to resend invite');
        }
        return res;
    },

    // Revoke pending invite
    revokeInvite: async (workspaceId, authUserId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/invitations/${authUserId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to revoke invite');
        }
        return res;
    },

    // Member item permissions
    getMemberPermissions: async (workspaceId, authUserId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}/permissions`);
        if (!response.ok) return [];
        const res = await response.json();
        return res.permissions || [];
    },

    bulkUpdatePermissions: async (workspaceId, authUserId, permissions) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/members/${authUserId}/permissions/bulk`, {
            method: 'POST',
            body: JSON.stringify({ permissions }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update permissions');
        }
        return res;
    },

    // Workspace Groups
    listGroups: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups`);
        if (!response.ok) return [];
        const res = await response.json();
        return res.data || [];
    },

    getGroup: async (workspaceId, groupId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}`);
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to load group');
        }
        return res.data;
    },

    createGroup: async (workspaceId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to create group');
        }
        return res.data;
    },

    deleteGroup: async (workspaceId, groupId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete group');
        }
        return res;
    },

    addGroupMember: async (workspaceId, groupId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}/members`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to add member to group');
        }
        return res.data;
    },

    updateGroupMember: async (workspaceId, groupId, authUserId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}/members/${authUserId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update group member');
        }
        return res.data;
    },

    removeGroupMember: async (workspaceId, groupId, authUserId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}/members/${authUserId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to remove group member');
        }
        return res;
    },

    createAdminRequest: async (workspaceId, groupId, targetEmail, note = null) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}/admin-requests`, {
            method: 'POST',
            body: JSON.stringify({ targetEmail, note }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to submit admin request');
        }
        return res.data;
    },

    listAdminRequests: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/admin-requests`);
        if (!response.ok) return [];
        const res = await response.json();
        return res.data || [];
    },

    reviewAdminRequest: async (workspaceId, requestId, action, note = null) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/admin-requests/${requestId}/review`, {
            method: 'POST',
            body: JSON.stringify({ action, note }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to review admin request');
        }
        return res.data;
    },

    updateGroup: async (workspaceId, groupId, payload) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/groups/${groupId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to update group');
        }
        return res.data || res;
    },

    // Ownership Transfer
    getPendingTransfer: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/transfer/pending`);
        if (!response.ok) return null;
        const res = await response.json();
        return res.data || null;
    },

    requestTransfer: async (workspaceId, toEmail) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/transfer/request`, {
            method: 'POST',
            body: JSON.stringify({ targetEmail: toEmail }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to initiate ownership transfer');
        }
        return res.data || res;
    },

    verifyTransfer: async (workspaceId, transferId, otpCode, tfaCode = '') => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/transfer/verify`, {
            method: 'POST',
            body: JSON.stringify({ transferId, otpCode, tfaCode }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to verify ownership transfer');
        }
        return res;
    },

    cancelTransfer: async (workspaceId, transferId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/transfer/${transferId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to cancel transfer');
        }
        return res;
    },

    // Workspace Audit Logs
    getAuditLogs: async (workspaceId, limit = 50, offset = 0) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/audit?limit=${limit}&offset=${offset}`);
        if (!response.ok) return { data: [], total: 0 };
        const res = await response.json();
        return { data: res.data || [], total: res.total || 0 };
    },
};

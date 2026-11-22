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
};

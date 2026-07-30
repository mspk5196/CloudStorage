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

    // Delete workspace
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
};

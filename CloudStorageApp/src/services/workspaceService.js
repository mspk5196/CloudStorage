import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const workspaceService = {
    // Get all user workspaces
    getWorkspaces: async () => {
        const response = await fetchWithAuth(`${API_URL}/workspaces`);
        if (!response.ok) {
            throw new Error('Failed to fetch workspaces');
        }
        return response.json();
    },

    // Create a new workspace
    createWorkspace: async (name, description) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces`, {
            method: 'POST',
            body: JSON.stringify({ name, description }),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Failed to create workspace');
        }
        return data;
    },

    // Get workspace details and members
    getWorkspaceDetails: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}`);
        if (!response.ok) {
            throw new Error('Failed to fetch workspace details');
        }
        return response.json();
    }
};

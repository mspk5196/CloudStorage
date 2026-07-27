import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const deviceService = {
    // Get all registered storage connector devices for workspace
    getDevices: async (workspaceId) => {
        const query = workspaceId ? `?workspaceId=${workspaceId}` : '';
        const response = await fetchWithAuth(`${API_URL}/devices${query}`);
        if (!response.ok) {
            throw new Error('Failed to fetch connector devices');
        }
        return response.json();
    }
};

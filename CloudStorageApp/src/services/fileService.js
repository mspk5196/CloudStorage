import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const fileService = {
    // Get file listing for workspace and directory
    getFiles: async (workspaceId, parentDir = '') => {
        const query = new URLSearchParams({ workspaceId, parentDir }).toString();
        const response = await fetchWithAuth(`${API_URL}/files?${query}`);
        if (!response.ok) {
            throw new Error('Failed to fetch files');
        }
        return response.json();
    },

    // Create a new folder
    createFolder: async (workspaceId, folderName, parentDir = '') => {
        const response = await fetchWithAuth(`${API_URL}/files/folder`, {
            method: 'POST',
            body: JSON.stringify({ workspaceId, folderName, parentDir }),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Failed to create folder');
        }
        return data;
    },

    // Delete file or folder
    deleteItem: async (fileId) => {
        const response = await fetchWithAuth(`${API_URL}/files/${fileId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error('Failed to delete item');
        }
        return response.json();
    },

    // Get public/shared link for file
    getShareLink: async (fileId) => {
        const response = await fetchWithAuth(`${API_URL}/files/${fileId}/share-link`, {
            method: 'POST',
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Failed to generate share link');
        }
        return data;
    }
};

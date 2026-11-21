import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export function formatBytes(bytes) {
    const b = Number(bytes);
    if (!b || isNaN(b) || b <= 0) return '—';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export const trashService = {
    // List trashed files and folders in a workspace
    list: async (workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash`);
        if (!response.ok) {
            throw new Error('Failed to load trash items');
        }
        const data = await response.json();
        return data.data || { files: [], folders: [] };
    },

    // Empty entire trash bin
    empty: async (workspaceId, all = true) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash/empty?all=${all}`, {
            method: 'POST',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to empty trash');
        }
        return data;
    },

    // Restore single file
    restoreFile: async (workspaceId, fileId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash/files/${fileId}/restore`, {
            method: 'POST',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to restore file');
        }
        return data;
    },

    // Permanently purge single file
    purgeFile: async (workspaceId, fileId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash/files/${fileId}`, {
            method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to permanently delete file');
        }
        return data;
    },

    // Restore single folder
    restoreFolder: async (workspaceId, folderId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash/folders/${folderId}/restore`, {
            method: 'POST',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to restore folder');
        }
        return data;
    },

    // Permanently purge single folder
    purgeFolder: async (workspaceId, folderId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/trash/folders/${folderId}`, {
            method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to permanently delete folder');
        }
        return data;
    },
};


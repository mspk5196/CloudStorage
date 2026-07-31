import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const fileService = {
    // Fetch files and folders for a workspace from PostgreSQL DB
    getFiles: async (workspaceId, folderId = null) => {
        const queryParams = new URLSearchParams({ limit: '100', offset: '0' });
        if (folderId) {
            queryParams.append('folderId', folderId);
        }

        // Fetch files
        const filesRes = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}?${queryParams}`);
        // Fetch folders
        const foldersRes = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/folders`);

        let filesList = [];
        let foldersList = [];

        if (filesRes.ok) {
            const data = await filesRes.json();
            filesList = (data.data || data || []).map(f => ({
                id: f.id || String(f.file_id),
                name: f.file_name || f.name,
                isFolder: false,
                size: f.file_size ? `${(f.file_size / (1024 * 1024)).toFixed(1)} MB` : '0 MB',
                rawSize: f.file_size || 0,
                updatedAt: f.created_at ? new Date(f.created_at).toLocaleDateString() : 'Recent',
                mimeType: f.mime_type,
            }));
        }

        if (foldersRes.ok) {
            const data = await foldersRes.json();
            const rawFolders = data.data || data || [];
            foldersList = rawFolders
                .filter(f => folderId ? String(f.parent_folder_id) === String(folderId) : !f.parent_folder_id)
                .map(f => ({
                    id: String(f.id),
                    name: f.name,
                    isFolder: true,
                    size: '--',
                    updatedAt: f.created_at ? new Date(f.created_at).toLocaleDateString() : 'Folder',
                }));
        }

        return [...foldersList, ...filesList];
    },

    // Create a folder in PostgreSQL DB
    createFolder: async (workspaceId, name, parentFolderId = null, deviceId = null) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/folders`, {
            method: 'POST',
            body: JSON.stringify({ name, parentFolderId, deviceId }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to create folder');
        }
        return res.data || res;
    },

    // Rename a folder or file
    renameItem: async (workspaceId, id, name, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/folders/${id}`
            : `${API_URL}/files/workspace/${workspaceId}/${id}`;

        const response = await fetchWithAuth(endpoint, {
            method: 'PATCH',
            body: JSON.stringify({ name }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to rename item');
        }
        return res;
    },

    // Delete a file
    deleteFile: async (workspaceId, fileId) => {
        const response = await fetchWithAuth(`${API_URL}/files/workspace/${workspaceId}/${fileId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete file');
        }
        return res;
    },

    // Delete a folder
    deleteFolder: async (workspaceId, folderId) => {
        const response = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/folders/${folderId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to delete folder');
        }
        return res;
    },

    // Generate public share link for file/folder
    getShareLink: async (item) => {
        const isFolder = item?.isFolder || false;
        const itemId = item?.id || item;
        const endpoint = isFolder
            ? `${API_URL}/folders/${itemId}/share`
            : `${API_URL}/files/${itemId}/share`;

        try {
            const response = await fetchWithAuth(endpoint, { method: 'POST' });
            if (response.ok) {
                const res = await response.json();
                return { shareUrl: res.shareUrl || res.data?.shareUrl };
            }
        } catch (e) {
            console.log('Share link fallback:', e.message);
        }
        return { shareUrl: `${API_URL.replace('/api', '')}/s/${itemId}` };
    },

    // Fetch shared files for user
    getSharedFiles: async () => {
        const response = await fetchWithAuth(`${API_URL}/files/shared`);
        if (!response.ok) {
            return [];
        }
        const data = await response.json();
        return data.data || data || [];
    },

    // Move a file or folder
    moveItem: async (workspaceId, id, targetFolderId = null, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/folders/${id}/move`
            : `${API_URL}/files/workspace/${workspaceId}/${id}/move`;

        const response = await fetchWithAuth(endpoint, {
            method: 'POST',
            body: JSON.stringify({ targetFolderId }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to move item');
        }
        return res;
    },

    // Copy a file or folder
    copyItem: async (workspaceId, id, targetFolderId = null, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/folders/${id}/copy`
            : `${API_URL}/files/workspace/${workspaceId}/${id}/copy`;

        const response = await fetchWithAuth(endpoint, {
            method: 'POST',
            body: JSON.stringify({ targetFolderId }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to copy item');
        }
        return res;
    },
};

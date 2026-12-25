import { fetchWithAuth, getAuthToken, setAuthToken } from './api';
import { API_URL } from '../utils/env';
import { nativeFileService } from './nativeFileService';

export function formatBytes(bytes) {
    const b = Number(bytes);
    if (!b || isNaN(b) || b <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export const fileService = {
    // Fetch files and folders for a workspace from PostgreSQL DB
    getFiles: async (workspaceId, folderId = null) => {
        const targetFolderId = (folderId && folderId !== 'null' && folderId !== 'undefined' && folderId !== 'root') ? folderId : null;
        const queryParams = new URLSearchParams({ limit: '100', offset: '0' });
        if (targetFolderId) {
            queryParams.append('folderId', targetFolderId);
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
                size: formatBytes(f.file_size || f.size || 0),
                rawSize: Number(f.file_size || f.size || 0),
                updatedAt: f.created_at ? new Date(f.created_at).toLocaleDateString() : 'Recent',
                mimeType: f.mime_type,
            }));
        }

        if (foldersRes.ok) {
            const data = await foldersRes.json();
            const rawFolders = data.data || data || [];
            foldersList = rawFolders
                .filter(f => targetFolderId ? String(f.parent_folder_id) === String(targetFolderId) : !f.parent_folder_id)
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

    // Upload file(s) to PostgreSQL DB / Workspace Storage with real-time progress
    uploadFiles: async (workspaceId, fileOrFiles, folderId = null, deviceId = null, abortSignal = null, onProgress = null) => {
        const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
        const formData = new FormData();
        files.forEach((fileObj) => {
            formData.append('files', {
                uri: fileObj.uri,
                name: fileObj.name || 'document',
                type: fileObj.type || 'application/octet-stream',
            });
        });
        if (folderId) formData.append('folderId', folderId);
        if (deviceId) formData.append('deviceId', deviceId);

        const token = await getAuthToken();
        const url = `${API_URL}/files/workspace/${workspaceId}/upload`;

        return new Promise((resolve, reject) => {
            if (abortSignal?.aborted) {
                const err = new Error('Upload cancelled');
                err.name = 'AbortError';
                reject(err);
                return;
            }

            const xhr = new XMLHttpRequest();
            xhr.timeout = 0;
            xhr.open('POST', url);
            if (token) {
                xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            }

            const onAbort = () => {
                xhr.abort();
            };
            if (abortSignal) {
                abortSignal.addEventListener('abort', onAbort, { once: true });
            }

            const cleanup = () => {
                if (abortSignal) {
                    abortSignal.removeEventListener('abort', onAbort);
                }
            };

            xhr.upload.onprogress = (event) => {
                if (onProgress && event.lengthComputable) {
                    onProgress(event.loaded, event.total);
                }
            };

            xhr.onload = async () => {
                cleanup();
                if (xhr.status === 401) {
                    await setAuthToken(null);
                }
                let parsed = {};
                try {
                    parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
                } catch (_) {}

                if (xhr.status >= 200 && xhr.status < 300 && parsed.success !== false) {
                    resolve(parsed);
                } else {
                    reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
                }
            };

            xhr.onerror = () => {
                cleanup();
                reject(new Error('Network error while uploading'));
            };

            xhr.onabort = () => {
                cleanup();
                const err = new Error('Upload cancelled');
                err.name = 'AbortError';
                reject(err);
            };

            xhr.send(formData);
        });
    },

    uploadFile: async (workspaceId, fileObj, folderId = null, deviceId = null, abortSignal = null, onProgress = null) => {
        return fileService.uploadFiles(workspaceId, [fileObj], folderId, deviceId, abortSignal, onProgress);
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

    // Fetch shared files for user (returns { inbound, outbound })
    getSharedFiles: async () => {
        const response = await fetchWithAuth(`${API_URL}/files/shared`);
        if (!response.ok) {
            return { inbound: [], outbound: [] };
        }
        const data = await response.json();
        if (Array.isArray(data.inbound) || Array.isArray(data.outbound)) {
            return {
                inbound: Array.isArray(data.inbound) ? data.inbound : [],
                outbound: Array.isArray(data.outbound) ? data.outbound : [],
            };
        }
        const list = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
        return { inbound: list, outbound: [] };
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

    // Download an entire folder zipped
    downloadFolder: async (workspaceId, folderId, folderName = 'folder') => {
        const token = await getAuthToken();
        const cleanName = `${(folderName || 'folder').replace(/[/\\?%*:|"<>]/g, '_')}.zip`;
        const url = `${API_URL}/workspaces/${workspaceId}/folders/${folderId}/download?token=${encodeURIComponent(token || '')}`;
        return await nativeFileService.downloadFile(url, cleanName, 'application/zip', {
            size: 'ZIP Archive',
            workspaceName: 'Workspace',
        });
    },

    // Batch download multiple files and folders zipped
    downloadBatch: async (workspaceId, fileIds = [], folderIds = [], archiveName = 'download.zip') => {
        const token = await getAuthToken();
        const params = new URLSearchParams();
        if (token) params.append('token', token);
        if (fileIds.length > 0) params.append('fileIds', fileIds.join(','));
        if (folderIds.length > 0) params.append('folderIds', folderIds.join(','));
        const cleanName = archiveName.endsWith('.zip') ? archiveName : `${archiveName}.zip`;
        const url = `${API_URL}/workspaces/${workspaceId}/folders/download-batch?${params.toString()}`;
        return await nativeFileService.downloadFile(url, cleanName, 'application/zip', {
            size: 'ZIP Archive',
            workspaceName: 'Workspace',
        });
    },

    // ── ACL & Permissions Management (Matching Web ACL Drawer) ──
    getAcl: async (workspaceId, itemId, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/acl/${itemId}`
            : `${API_URL}/workspaces/${workspaceId}/acl/file/${itemId}`;
        const response = await fetchWithAuth(endpoint);
        const data = await response.json();
        return data || {};
    },

    shareWithEmail: async (workspaceId, itemId, email, accessLevel = 'READ', isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/acl/${itemId}/share`
            : `${API_URL}/workspaces/${workspaceId}/acl/file/${itemId}/share`;
        const response = await fetchWithAuth(endpoint, {
            method: 'POST',
            body: JSON.stringify({ email, accessLevel }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to share with user');
        }
        return data;
    },

    updateAclEntry: async (workspaceId, itemId, aclId, accessLevel = 'READ', isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/acl/${itemId}/${aclId}`
            : `${API_URL}/workspaces/${workspaceId}/acl/file/${itemId}/${aclId}`;
        const response = await fetchWithAuth(endpoint, {
            method: 'PUT',
            body: JSON.stringify({ accessLevel }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to update access level');
        }
        return data;
    },

    revokeAclEntry: async (workspaceId, itemId, aclId, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/acl/${itemId}/${aclId}`
            : `${API_URL}/workspaces/${workspaceId}/acl/file/${itemId}/${aclId}`;
        const response = await fetchWithAuth(endpoint, {
            method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to revoke access');
        }
        return data;
    },

    setLinkSharing: async (workspaceId, itemId, enabled, accessLevel = 'READ', isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/acl/${itemId}/link`
            : `${API_URL}/workspaces/${workspaceId}/acl/file/${itemId}/link`;
        const response = await fetchWithAuth(endpoint, {
            method: 'POST',
            body: JSON.stringify({ enabled, accessLevel }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to update link sharing');
        }
        return data;
    },

    setGroupAcl: async (workspaceId, groupId, itemId, accessLevel = 'READ', isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/groups/${groupId}/acl/folder/${itemId}`
            : `${API_URL}/workspaces/${workspaceId}/groups/${groupId}/acl/file/${itemId}`;
        const response = await fetchWithAuth(endpoint, {
            method: 'POST',
            body: JSON.stringify({ accessLevel }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to share with group');
        }
        return data;
    },

    revokeGroupAcl: async (workspaceId, groupId, itemId, isFolder = false) => {
        const endpoint = isFolder
            ? `${API_URL}/workspaces/${workspaceId}/groups/${groupId}/acl/folder/${itemId}`
            : `${API_URL}/workspaces/${workspaceId}/groups/${groupId}/acl/file/${itemId}`;
        const response = await fetchWithAuth(endpoint, {
            method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to remove group access');
        }
        return data;
    },
};

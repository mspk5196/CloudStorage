import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const deviceService = {
    // Fetch registered storage connector devices for a workspace from PostgreSQL DB
    getDevices: async (workspaceId = null) => {
        const url = workspaceId
            ? `${API_URL}/devices/workspace/${workspaceId}`
            : `${API_URL}/devices/workspace/all`;

        try {
            const response = await fetchWithAuth(url);
            if (response.ok) {
                const data = await response.json();
                const rawList = data.data || data || [];
                return rawList.map(d => ({
                    id: String(d.id),
                    uuid: d.uuid || String(d.id),
                    deviceName: d.device_name || d.deviceName,
                    workspaceId: d.workspace_id,
                    workspaceName: d.workspace_name,
                    osType: d.os_type || d.osType || 'WINDOWS',
                    status: d.status || 'OFFLINE',
                    storagePath: d.storage_path || 'Default Storage',
                    usedSpace: d.used_space ? `${(d.used_space / (1024 * 1024 * 1024)).toFixed(1)} GB` : '0 GB',
                    totalStorageBytes: d.total_storage_bytes ? `${(d.total_storage_bytes / (1024 * 1024 * 1024)).toFixed(0)} GB` : 'Unbound',
                    lastSeen: d.last_seen ? new Date(d.last_seen).toLocaleTimeString() : 'Offline',
                }));
            }
        } catch (e) {
            console.log('Error fetching devices from DB:', e.message);
        }
        return [];
    },

    // Unlink device
    deleteDevice: async (deviceId) => {
        const response = await fetchWithAuth(`${API_URL}/devices/${deviceId}`, {
            method: 'DELETE',
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to unlink device');
        }
        return res;
    },
};

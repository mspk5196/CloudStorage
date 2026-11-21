import { fetchWithAuth } from './api';
import { API_URL } from '../utils/env';

export const deviceService = {
    // Fetch registered storage connector devices for a workspace or all user workspaces
    getDevices: async (workspaceId = null) => {
        const url = workspaceId
            ? `${API_URL}/devices/workspace/${workspaceId}`
            : `${API_URL}/devices/workspace/all`;

        try {
            const response = await fetchWithAuth(url);
            if (response.ok) {
                const data = await response.json();
                const rawList = data.data || data || [];
                return rawList.map(d => {
                    const used = Number(d.used_space) || 0;
                    const total = Number(d.total_storage_bytes) || 0;
                    return {
                        id: String(d.id),
                        uuid: d.uuid || String(d.id),
                        deviceName: d.device_name || d.deviceName || 'Unnamed Device',
                        workspaceId: d.workspace_id,
                        workspaceName: d.workspace_name || 'Personal Workspace',
                        osType: (d.os_type || d.osType || 'WINDOWS').toUpperCase(),
                        status: d.status || 'OFFLINE',
                        storagePath: d.storage_path || 'Default Storage',
                        rawUsedBytes: used,
                        rawTotalBytes: total,
                        usedSpaceFormatted: used > 0
                            ? used >= 1024 * 1024 * 1024
                                ? `${(used / (1024 * 1024 * 1024)).toFixed(1)} GB`
                                : `${(used / (1024 * 1024)).toFixed(0)} MB`
                            : '0 GB',
                        totalSpaceFormatted: total > 0
                            ? total >= 1024 * 1024 * 1024 * 1024
                                ? `${(total / (1024 * 1024 * 1024 * 1024)).toFixed(1)} TB`
                                : `${(total / (1024 * 1024 * 1024)).toFixed(0)} GB`
                            : 'Unlimited',
                        usedPercent: total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0,
                        lastSeen: d.last_seen ? new Date(d.last_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Offline',
                    };
                });
            }
        } catch (e) {
            console.log('Error fetching devices from DB:', e.message);
        }
        return [];
    },

    // Unlink device from workspace
    deleteDevice: async (deviceId, workspaceId) => {
        const response = await fetchWithAuth(`${API_URL}/devices/${deviceId}`, {
            method: 'DELETE',
            body: JSON.stringify({ workspaceId }),
        });
        const res = await response.json();
        if (!response.ok || res.success === false) {
            throw new Error(res.message || 'Failed to unlink device');
        }
        return res;
    },
};

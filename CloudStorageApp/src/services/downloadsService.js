import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@mystor_downloads_history_v1';

export const downloadsService = {
    /**
     * Retrieve all downloaded files history
     */
    getDownloads: async () => {
        try {
            const raw = await AsyncStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const list = JSON.parse(raw);
            return Array.isArray(list) ? list : [];
        } catch (e) {
            console.error('Failed to get downloads history:', e);
            return [];
        }
    },

    /**
     * Record a new downloaded file or zip archive
     */
    addDownload: async ({ id, name, size = '--', mimeType = null, workspaceName = null, url = null }) => {
        try {
            const existing = await downloadsService.getDownloads();
            const newItem = {
                id: id || `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                name: name || 'Downloaded file',
                size: size || '--',
                mimeType: mimeType || 'application/octet-stream',
                workspaceName: workspaceName || 'Cloud Storage',
                downloadedAt: new Date().toISOString(),
                url: url || null,
            };

            // Avoid duplicate by id or name
            const filtered = existing.filter(item => item.name !== newItem.name);
            const updated = [newItem, ...filtered].slice(0, 100); // Keep last 100
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return newItem;
        } catch (e) {
            console.error('Failed to record download:', e);
            return null;
        }
    },

    /**
     * Remove an item from download history
     */
    removeDownload: async (id) => {
        try {
            const existing = await downloadsService.getDownloads();
            const updated = existing.filter(item => item.id !== id);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return true;
        } catch (e) {
            console.error('Failed to remove download:', e);
            return false;
        }
    },

    /**
     * Clear all download history
     */
    clearAll: async () => {
        try {
            await AsyncStorage.removeItem(STORAGE_KEY);
            return true;
        } catch (e) {
            console.error('Failed to clear downloads:', e);
            return false;
        }
    },
};


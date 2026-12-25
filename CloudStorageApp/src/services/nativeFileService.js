import { NativeModules, Linking, Alert } from 'react-native';
import { downloadsService } from './downloadsService';

const { FileHandler } = NativeModules;

export const nativeFileService = {
    /**
     * Download a file completely in-app using Android DownloadManager.
     * Shows system notification and saves directly to user's Downloads folder.
     */
    downloadFile: async (url, fileName, mimeType = null, meta = {}) => {
        let downloadId = null;
        if (FileHandler && FileHandler.downloadFile) {
            try {
                downloadId = await FileHandler.downloadFile(url, fileName, mimeType);
            } catch (err) {
                console.error('[NativeFileService] DownloadManager error:', err);
            }
        }

        // Record in downloads history
        await downloadsService.addDownload({
            downloadId,
            name: fileName,
            size: meta.size || '--',
            mimeType: mimeType || 'application/octet-stream',
            workspaceName: meta.workspaceName || 'MyStor',
            url,
            status: downloadId ? 'DOWNLOADING' : 'COMPLETED',
        }).catch(() => {});

        if (downloadId) {
            return { success: true, downloadId, fileName };
        }

        // Fallback to opening URL if native module is not ready
        await Linking.openURL(url);
        return { success: true, downloadId: null, fileName };
    },

    /**
     * Cancel an active download via Android DownloadManager.
     */
    cancelDownload: async (downloadId) => {
        if (!downloadId) return false;
        try {
            if (FileHandler && FileHandler.cancelDownload) {
                await FileHandler.cancelDownload(String(downloadId));
            }
            await downloadsService.updateStatus(downloadId, 'CANCELLED');
            return true;
        } catch (err) {
            console.error('[NativeFileService] cancelDownload error:', err);
            return false;
        }
    },

    /**
     * Query current download progress/status from Android DownloadManager.
     */
    getDownloadStatus: async (downloadId) => {
        if (!downloadId || !FileHandler?.getDownloadStatus) return null;
        try {
            return await FileHandler.getDownloadStatus(String(downloadId));
        } catch (_) {
            return null;
        }
    },

    /**
     * Download to cache and launch Android's native app selection chooser (Open with...).
     */
    openInDefaultApp: async (url, fileName, mimeType = null) => {
        if (FileHandler && FileHandler.openFileWithDefaultApp) {
            try {
                await FileHandler.openFileWithDefaultApp(url, fileName, mimeType);
                return true;
            } catch (err) {
                console.error('[NativeFileService] openWithDefaultApp error:', err);
                if (err.code === 'ERR_NO_APP') {
                    Alert.alert(
                        'No Compatible App',
                        `No application found on your device to open "${fileName}". Please install a viewer from Google Play Store or use In-App Preview.`,
                        [{ text: 'OK' }]
                    );
                    return false;
                }
                Alert.alert('Cannot Open File', err.message || 'Failed to open file in default app');
                return false;
            }
        }

        // Fallback to Linking
        try {
            await Linking.openURL(url);
            return true;
        } catch (e) {
            Alert.alert('Open Error', 'Could not open file on this device.');
            return false;
        }
    },

    /**
     * Copy text to the device clipboard with native feedback.
     */
    copyToClipboard: async (text) => {
        if (FileHandler && FileHandler.copyToClipboard) {
            try {
                await FileHandler.copyToClipboard(String(text));
                return true;
            } catch (err) {
                console.error('[NativeFileService] copyToClipboard error:', err);
            }
        }
        return false;
    },

    /**
     * Recursively list files inside an Android SAF directory tree URI.
     */
    listDirectoryFiles: async (treeUri) => {
        if (FileHandler && FileHandler.listDirectoryFiles) {
            return await FileHandler.listDirectoryFiles(treeUri);
        }
        throw new Error('Directory listing is not supported on this platform');
    },

    /**
     * Save a text file (such as 2FA backup codes) into Downloads.
     */
    saveTextFile: async (fileName, content) => {
        if (FileHandler && FileHandler.saveTextFile) {
            return await FileHandler.saveTextFile(String(fileName), String(content));
        }
        return false;
    },

    /**
     * Read installed app versionName and versionCode from native PackageManager.
     */
    getAppVersion: async () => {
        if (FileHandler && FileHandler.getAppVersion) {
            try {
                return await FileHandler.getAppVersion();
            } catch (_) {}
        }
        return null;
    },
};


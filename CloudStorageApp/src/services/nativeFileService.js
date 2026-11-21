import { NativeModules, Linking, Alert } from 'react-native';
import { downloadsService } from './downloadsService';

const { FileHandler } = NativeModules;

export const nativeFileService = {
    /**
     * Download a file completely in-app using Android DownloadManager.
     * Shows system notification and saves directly to user's Downloads folder.
     */
    downloadFile: async (url, fileName, mimeType = null, meta = {}) => {
        // Record in downloads history
        downloadsService.addDownload({
            name: fileName,
            size: meta.size || '--',
            mimeType: mimeType || 'application/octet-stream',
            workspaceName: meta.workspaceName || 'MyStor',
            url,
        }).catch(() => {});

        if (FileHandler && FileHandler.downloadFile) {
            try {
                await FileHandler.downloadFile(url, fileName, mimeType);
                Alert.alert(
                    'Download Started',
                    `"${fileName}" is downloading in the background. Check your notification panel for progress.`,
                    [{ text: 'OK' }]
                );
                return true;
            } catch (err) {
                console.error('[NativeFileService] DownloadManager error:', err);
            }
        }
        // Fallback to opening URL if native module is not ready
        await Linking.openURL(url);
        return true;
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
};


import { API_URL } from '../utils/env';
import { APP_VERSION, APP_BUILD_NUMBER, PLATFORM } from '../utils/version';
import { nativeFileService } from './nativeFileService';

/**
 * Compare two semver strings: returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal.
 */
function compareSemVer(v1, v2) {
    if (!v1 || !v2) return 0;
    const clean1 = String(v1).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const clean2 = String(v2).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const maxLen = Math.max(clean1.length, clean2.length);

    for (let i = 0; i < maxLen; i++) {
        const num1 = clean1[i] || 0;
        const num2 = clean2[i] || 0;
        if (num1 > num2) return 1;
        if (num1 < num2) return -1;
    }
    return 0;
}

export const versionService = {
    currentVersion: APP_VERSION,
    currentBuildNumber: APP_BUILD_NUMBER,

    /**
     * Fetch the latest published Android app version from the backend.
     */
    getLatestVersion: async () => {
        try {
            const res = await fetch(`${API_URL}/app-version/latest?platform=${PLATFORM}`);
            if (res.ok) {
                const json = await res.json();
                return json.data || null;
            }
        } catch (err) {
            console.log('[VersionService] Failed to check for latest version:', err.message);
        }
        return null;
    },

    /**
     * Resolve the actual installed app version from native PackageManager, with JS fallback.
     */
    getInstalledVersion: async () => {
        const nativeInfo = await nativeFileService.getAppVersion();
        return {
            versionName: nativeInfo?.versionName || APP_VERSION,
            versionCode: Number(nativeInfo?.versionCode || APP_BUILD_NUMBER),
        };
    },

    /**
     * Check if an update is available and whether it is mandatory.
     */
    checkForUpdate: async () => {
        const installed = await versionService.getInstalledVersion();
        const currentVersion = installed.versionName;
        const currentBuildNumber = installed.versionCode;

        const latest = await versionService.getLatestVersion();
        if (!latest) {
            return {
                checked: true,
                updateAvailable: false,
                isMandatory: false,
                currentVersion,
                currentBuildNumber,
                latestVersion: currentVersion,
                latest: null,
            };
        }

        const cmp = compareSemVer(latest.version, currentVersion);
        const latestCode = Number(latest.versionCode || 0);
        const updateAvailable = cmp > 0 || (cmp === 0 && latestCode > 0 && latestCode > currentBuildNumber);

        // An update is mandatory if:
        // 1. Backend marked the update_type as 'MANDATORY'
        // 2. Or the current installed version is below the backend's min_version
        const cmpMin = latest.minVersion ? compareSemVer(currentVersion, latest.minVersion) : 0;
        const isMandatory = updateAvailable && (latest.updateType === 'MANDATORY' || cmpMin < 0);

        return {
            checked: true,
            updateAvailable,
            isMandatory,
            currentVersion,
            currentBuildNumber,
            latestVersion: latest.version,
            updateType: latest.updateType || 'FLEXIBLE',
            releaseNotes: latest.releaseNotes || 'Bug fixes and performance improvements.',
            downloadUrl: latest.downloadUrl,
            latest,
        };
    },
};


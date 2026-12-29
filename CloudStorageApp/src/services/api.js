import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../utils/env';

const ACCESS_TOKEN_KEY = 'cloud_auth_token';
const REFRESH_TOKEN_KEY = 'cloud_refresh_token';

export const getAuthToken = async () => {
    try {
        return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    } catch (e) {
        return null;
    }
};

export const setAuthToken = async (token) => {
    try {
        if (token) {
            await AsyncStorage.setItem(ACCESS_TOKEN_KEY, token);
        } else {
            await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
        }
    } catch (e) {
        console.error('Failed to save auth token:', e);
    }
};

export const getRefreshToken = async () => {
    try {
        return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    } catch (e) {
        return null;
    }
};

export const setRefreshToken = async (token) => {
    try {
        if (token) {
            await AsyncStorage.setItem(REFRESH_TOKEN_KEY, token);
        } else {
            await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
        }
    } catch (e) {
        console.error('Failed to save refresh token:', e);
    }
};

let refreshPromise = null;

export const refreshSessionTokens = async () => {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) return null;

        const resp = await fetch(`${API_URL}/auth/refresh-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
        });
        const data = await resp.json().catch(() => ({}));
        const payload = data?.data || data;
        const newAccess = payload?.access_token || payload?.accessToken;
        const newRefresh = payload?.refresh_token || payload?.refreshToken;

        if (!resp.ok || !newAccess) {
            return null;
        }

        await setAuthToken(newAccess);
        if (newRefresh) {
            await setRefreshToken(newRefresh);
        }
        return newAccess;
    })()
        .catch(() => null)
        .finally(() => {
            refreshPromise = null;
        });

    return refreshPromise;
};

export const fetchWithAuth = async (url, options = {}) => {
    const token = await getAuthToken();
    const isFormData = options.body instanceof FormData;
    const buildHeaders = (bearer) => {
        const h = {
            ...(!isFormData && { 'Content-Type': 'application/json' }),
            ...(bearer && { Authorization: `Bearer ${bearer}` }),
            ...options.headers,
        };
        if (isFormData && h['Content-Type']) {
            delete h['Content-Type'];
        }
        return h;
    };

    let response = await fetch(url, {
        ...options,
        headers: buildHeaders(token),
    });

    if (response.status === 401 && !options._retried && !String(url).includes('/auth/refresh-token')) {
        const newToken = await refreshSessionTokens();
        if (newToken) {
            response = await fetch(url, {
                ...options,
                _retried: true,
                headers: buildHeaders(newToken),
            });
            if (response.status !== 401) {
                return response;
            }
        }
        await setAuthToken(null);
        await setRefreshToken(null);
    }

    return response;
};

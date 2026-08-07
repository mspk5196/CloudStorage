import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../utils/env';

export const getAuthToken = async () => {
    try {
        return await AsyncStorage.getItem('cloud_auth_token');
    } catch (e) {
        return null;
    }
};

export const setAuthToken = async (token) => {
    try {
        if (token) {
            await AsyncStorage.setItem('cloud_auth_token', token);
        } else {
            await AsyncStorage.removeItem('cloud_auth_token');
        }
    } catch (e) {
        console.error('Failed to save auth token:', e);
    }
};

export const fetchWithAuth = async (url, options = {}) => {
    const token = await getAuthToken();
    const isFormData = options.body instanceof FormData;
    const headers = {
        ...(!isFormData && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };
    if (isFormData && headers['Content-Type']) {
        delete headers['Content-Type'];
    }

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        await setAuthToken(null);
    }

    return response;
};

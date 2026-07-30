import { fetchWithAuth, setAuthToken } from './api';
import { API_URL } from '../utils/env';

export const authService = {
    // Login with email and password via WebBackend (which wraps @mspkapps/auth-client)
    login: async (email, password) => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Login failed');
        }

        // Extract token returned by @mspkapps/auth-client
        const userToken = data?.data?.access_token
                       || data?.data?.accessToken
                       || data?.data?.user_token
                       || data?.access_token
                       || data?.user_token;

        const userData = data?.data?.user || data?.user || { email };

        if (!userToken) {
            throw new Error(data.message || 'No token returned from auth service');
        }

        await setAuthToken(userToken);
        return { token: userToken, user: userData, raw: data };
    },

    // Authenticate with Google ID token via WebBackend (/api/auth/google)
    googleLogin: async (idToken) => {
        const response = await fetch(`${API_URL}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_token: idToken }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Google authentication failed');
        }

        const userToken = data?.data?.access_token
                       || data?.data?.accessToken
                       || data?.data?.user_token
                       || data?.access_token
                       || data?.user_token;

        const userData = data?.data?.user || data?.user || {};

        if (!userToken) {
            throw new Error(data.message || 'No token returned from Google authentication');
        }

        await setAuthToken(userToken);
        return { token: userToken, user: userData, raw: data };
    },

    // Authenticate with Google OAuth Code via WebBackend (/api/auth/google-code)
    googleCode: async (code, redirectUri) => {
        const response = await fetch(`${API_URL}/auth/google-code`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, redirect_uri: redirectUri }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Google code exchange failed');
        }

        const userToken = data?.data?.access_token
                       || data?.data?.accessToken
                       || data?.data?.user_token
                       || data?.access_token
                       || data?.user_token;

        const userData = data?.data?.user || data?.user || {};

        if (!userToken) {
            throw new Error(data.message || 'No token returned from Google code exchange');
        }

        await setAuthToken(userToken);
        return { token: userToken, user: userData, raw: data };
    },

    // Register a new user account via WebBackend
    register: async (name, email, password) => {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Registration failed');
        }
        return data;
    },

    // Request password reset via WebBackend
    forgotPassword: async (email) => {
        const response = await fetch(`${API_URL}/auth/request-password-reset`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Password reset request failed');
        }
        return data;
    },

    // Verify stored JWT token against WebBackend
    verifyToken: async (token) => {
        const response = await fetch(`${API_URL}/auth/verify-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken: token }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error('Token verification failed');
        }
        return data;
    },

    // Fetch current user profile via WebBackend
    getProfile: async () => {
        const response = await fetchWithAuth(`${API_URL}/auth/profile`);
        if (!response.ok) {
            throw new Error('Failed to fetch user profile');
        }
        const data = await response.json();
        return data.data || data;
    },

    // Logout session
    logout: async () => {
        await setAuthToken(null);
    }
};

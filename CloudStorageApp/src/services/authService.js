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

        // Check if MFA challenge is required
        if (data.mfa_required) {
            return {
                mfaRequired: true,
                mfaToken: data.mfa_token,
                methods: data.methods || ['totp', 'backup_code'],
                raw: data
            };
        }

        // Check if mandatory MFA onboarding is required
        if (data.mfa_setup_required) {
            return {
                mfaSetupRequired: true,
                mfaToken: data.mfa_token,
                raw: data
            };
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

    // Authenticate with Google ID token via WebBackend (/api/auth/google -> @mspkapps/auth-client)
    googleLogin: async (idToken, accessToken = null) => {
        const response = await fetch(`${API_URL}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_token: idToken, idToken: idToken, access_token: accessToken }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Google authentication failed');
        }

        if (data.mfa_required) {
            return {
                mfaRequired: true,
                mfaToken: data.mfa_token,
                methods: data.methods || ['totp', 'backup_code'],
                raw: data
            };
        }

        if (data.mfa_setup_required) {
            return {
                mfaSetupRequired: true,
                mfaToken: data.mfa_token,
                raw: data
            };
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

        if (data.mfa_required) {
            return {
                mfaRequired: true,
                mfaToken: data.mfa_token,
                methods: data.methods || ['totp', 'backup_code'],
                raw: data
            };
        }

        if (data.mfa_setup_required) {
            return {
                mfaSetupRequired: true,
                mfaToken: data.mfa_token,
                raw: data
            };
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

    // Update current user profile (name, username, secondary email)
    updateProfile: async (updates) => {
        const response = await fetchWithAuth(`${API_URL}/auth/profile`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to update profile');
        }
        return data.data || data;
    },

    // Request password reset/change email link
    requestChangePasswordLink: async (email) => {
        const response = await fetchWithAuth(`${API_URL}/auth/request-change-password-link`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to send password reset link');
        }
        return data;
    },

    // Logout session
    logout: async () => {
        await setAuthToken(null);
    },

    // ── MFA Methods (delegated through WebBackend to @mspkapps/auth-client) ──

    // Verify MFA during login challenge (TOTP or backup recovery code)
    verifyMFA: async (mfaToken, code) => {
        const response = await fetch(`${API_URL}/auth/mfa/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mfa_token: mfaToken, code: code.trim() }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'MFA verification failed');
        }
        const userToken = data?.data?.access_token
                       || data?.data?.accessToken
                       || data?.data?.user_token
                       || data?.access_token
                       || data?.user_token;
        const userData = data?.data?.user || data?.user || {};
        if (userToken) {
            await setAuthToken(userToken);
        }
        return { token: userToken, user: userData, raw: data };
    },

    // Setup MFA during mandatory onboarding
    setupMFAOnboarding: async (mfaToken) => {
        const response = await fetch(`${API_URL}/auth/mfa/setup-onboarding`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mfa_token: mfaToken }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'MFA onboarding setup failed');
        }
        return data.data || data;
    },

    // Confirm MFA during mandatory onboarding
    confirmMFAOnboarding: async (mfaToken, code) => {
        const response = await fetch(`${API_URL}/auth/mfa/confirm-onboarding`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mfa_token: mfaToken, code: code.trim() }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'MFA onboarding confirmation failed');
        }
        const userToken = data?.data?.access_token
                       || data?.data?.accessToken
                       || data?.data?.user_token
                       || data?.access_token
                       || data?.user_token;
        const userData = data?.data?.user || data?.user || {};
        const backupCodes = data?.data?.backup_codes || data?.backup_codes || [];
        if (userToken) {
            await setAuthToken(userToken);
        }
        return { token: userToken, user: userData, backupCodes, raw: data };
    },

    // Get current user MFA status
    getMFAStatus: async () => {
        const response = await fetchWithAuth(`${API_URL}/auth/mfa/status`);
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to fetch MFA status');
        }
        return data.data || data;
    },

    // Initiate MFA setup for logged-in user
    setupMFA: async () => {
        const response = await fetchWithAuth(`${API_URL}/auth/mfa/setup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to start MFA setup');
        }
        return data.data || data;
    },

    // Confirm MFA for logged-in user
    confirmMFA: async (code) => {
        const response = await fetchWithAuth(`${API_URL}/auth/mfa/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code.trim() }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to confirm MFA');
        }
        return data.data || data;
    },

    // Regenerate backup recovery codes
    regenerateBackupCodes: async (code) => {
        const response = await fetchWithAuth(`${API_URL}/auth/mfa/backup-codes/regenerate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code.trim() }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to regenerate backup codes');
        }
        return data.data || data;
    },

    // Disable MFA
    disableMFA: async (code) => {
        const response = await fetchWithAuth(`${API_URL}/auth/mfa/disable`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: code.trim() }),
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
            throw new Error(data.message || 'Failed to disable MFA');
        }
        return data.data || data;
    }
};

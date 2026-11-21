import React, { createContext, useContext, useState, useEffect } from 'react';
import { Linking } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { getAuthToken, setAuthToken } from '../services/api';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setTokenState] = useState(null);
    const [loading, setLoading] = useState(true);

    const handleDeepLink = async (url) => {
        if (!url || !url.startsWith('mystor://auth')) return;
        try {
            const queryPart = url.split('?')[1];
            if (queryPart) {
                const params = new URLSearchParams(queryPart);
                const userToken = params.get('token');
                if (userToken) {
                    await setAuthToken(userToken);
                    setTokenState(userToken);
                    const profile = await authService.getProfile().catch(() => ({}));
                    setUser(profile);
                }
            }
        } catch (e) {
            console.error('Deep link auth error:', e);
        }
    };

    useEffect(() => {
        checkSession();

        // Listen for deep link redirects
        Linking.getInitialURL().then(handleDeepLink).catch(() => {});
        const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));
        return () => sub.remove();
    }, []);

    const checkSession = async () => {
        try {
            setLoading(true);
            const savedToken = await getAuthToken();
            if (savedToken) {
                try {
                    // Validate token via /api/auth/verify-token
                    await authService.verifyToken(savedToken);
                    setTokenState(savedToken);

                    // Fetch current user profile
                    const profile = await authService.getProfile();
                    setUser(profile);
                } catch (e) {
                    console.log('Stored token invalid or expired, clearing session:', e.message);
                    await authService.logout();
                    setTokenState(null);
                    setUser(null);
                }
            }
        } catch (e) {
            console.error('Session check error:', e);
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        const result = await authService.login(email, password);
        if (result.token) {
            setTokenState(result.token);
            setUser(result.user);
        }
        return result;
    };

    const googleLogin = async (idToken, accessToken = null) => {
        const result = await authService.googleLogin(idToken, accessToken);
        if (result.token) {
            setTokenState(result.token);
            setUser(result.user);
        }
        return result;
    };

    const googleCode = async (code, redirectUri) => {
        const result = await authService.googleCode(code, redirectUri);
        if (result.token) {
            setTokenState(result.token);
            setUser(result.user);
        }
        return result;
    };

    const setSession = (newToken, newUser) => {
        setTokenState(newToken);
        setUser(newUser);
    };

    const register = async (name, email, password) => {
        return await authService.register(name, email, password);
    };

    const logout = async () => {
        try {
            await GoogleSignin.signOut().catch(() => {});
        } catch (e) {}
        await authService.logout();
        setTokenState(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                isAuthenticated: !!token,
                login,
                googleLogin,
                googleCode,
                setSession,
                register,
                logout,
                checkSession,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

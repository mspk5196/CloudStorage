import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from '../api/auth.js';

const AuthContext = createContext(null);

const TOKEN_KEY = 'mspk_token';
const REFRESH_TOKEN_KEY = 'mspk_refresh_token';
const USER_KEY  = 'mspk_user';

export function AuthProvider({ children }) {
  const [token, setToken]         = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [user, setUser]           = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)) || null; }
    catch { return null; }
  });
  // Start as true only if there IS a stored token that needs validating
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY));
  const verifiedRef               = useRef(false);

  // On mount: validate stored token against MSPK Auth Service
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (!storedToken && !storedRefreshToken) {
      setIsLoading(false);
      return;
    }
    // Already verified in this session (e.g. after login())
    if (verifiedRef.current) {
      setIsLoading(false);
      return;
    }

    const tryRefresh = () => {
      if (!storedRefreshToken) {
        _clear();
        setIsLoading(false);
        return;
      }
      authApi.refreshToken(storedRefreshToken)
        .then((rRes) => {
          const rData = rRes.data?.data || rRes.data;
          const newToken = rData?.access_token || rData?.accessToken;
          const newRefresh = rData?.refresh_token || rData?.refreshToken;
          const newUser = rData?.user;
          if (newToken) {
            let existingUser = null;
            try { existingUser = JSON.parse(localStorage.getItem(USER_KEY)); } catch (_) {}
            saveSession(newToken, newUser || existingUser || {}, newRefresh);
          } else {
            _clear();
          }
        })
        .catch(() => _clear())
        .finally(() => setIsLoading(false));
    };

    if (storedToken) {
      authApi.verifyToken(storedToken)
        .then((res) => {
          const ok = res.data?.success !== false && (res.data?.data || res.data);
          if (ok && res.data?.valid !== false) {
            setToken(storedToken);
            try {
              const stored = localStorage.getItem(USER_KEY);
              if (stored) setUser(JSON.parse(stored));
            } catch { /* keep */ }
            setIsLoading(false);
          } else {
            tryRefresh();
          }
        })
        .catch(() => tryRefresh());
    } else {
      tryRefresh();
    }
  }, []);

  function _clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  const saveSession = useCallback((userToken, userData, userRefreshToken) => {
    localStorage.setItem(TOKEN_KEY, userToken);
    if (userRefreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, userRefreshToken);
    }
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    verifiedRef.current = true; // skip verify on next mount check
    setToken(userToken);
    setUser(userData);
    setIsLoading(false); // immediately ready — no need to re-verify
  }, []);

  /**
   * Login — accepts either credentials or a pre-fetched token (e.g. from Google auth or MFA).
   * If `token` is passed directly, skip the API call and save the session immediately.
   * MSPK Auth login returns: { success, data: { access_token, refresh_token, user } }
   * or MFA prompts: { mfa_required: true, mfa_token, ... } / { mfa_setup_required: true, mfa_token }
   */
  const login = useCallback(async ({ email, username, password, token: preToken, user: preUser, refreshToken: preRefresh } = {}) => {
    // Short-circuit: Google auth handler or MFA completion already has the token
    if (preToken) {
      saveSession(preToken, preUser || {}, preRefresh);
      return { success: true, user: preUser || {} };
    }

    const res     = await authApi.login({ email, username, password });
    const payload = res.data;

    // MFA Challenge required
    if (payload?.mfa_required) {
      return {
        mfa_required: true,
        mfa_token: payload.mfa_token,
        methods: payload.methods || ['totp', 'backup_code'],
      };
    }

    // Mandatory MFA Onboarding required
    if (payload?.mfa_setup_required) {
      return {
        mfa_setup_required: true,
        mfa_token: payload.mfa_token,
      };
    }

    // MSPK Auth returns: { success, data: { access_token, refresh_token, user } }
    const userToken = payload?.data?.access_token
                   ?? payload?.data?.accessToken
                   ?? payload?.data?.user_token
                   ?? payload?.access_token
                   ?? payload?.accessToken
                   ?? payload?.user_token;
    const userRefreshToken = payload?.data?.refresh_token
                          ?? payload?.data?.refreshToken
                          ?? payload?.refresh_token
                          ?? payload?.refreshToken;
    const userData  = payload?.data?.user ?? payload?.user ?? {};

    if (!userToken) throw new Error(payload?.message || 'No token received from auth service');
    saveSession(userToken, userData, userRefreshToken);
    return { success: true, user: userData };
  }, [saveSession]);

  /**
   * Register — returns response (caller handles next step).
   */
  const register = useCallback(async ({ email, username, password, name }) => {
    const res = await authApi.register({ email, username, password, name });
    return res.data;
  }, []);

  const logout = useCallback(() => {
    verifiedRef.current = false;
    _clear();
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, saveSession, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

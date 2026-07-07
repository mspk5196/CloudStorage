import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from '../api/auth.js';

const AuthContext = createContext(null);

const TOKEN_KEY = 'mspk_token';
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
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    // Already verified in this session (e.g. after login())
    if (verifiedRef.current) {
      setIsLoading(false);
      return;
    }

    authApi.verifyToken(storedToken)
      .then((res) => {
        const ok = res.data?.success !== false && (res.data?.data || res.data);
        if (ok) {
          setToken(storedToken);
          try {
            const stored = localStorage.getItem(USER_KEY);
            if (stored) setUser(JSON.parse(stored));
          } catch { /* keep */ }
        } else {
          _clear();
        }
      })
      .catch(() => _clear())
      .finally(() => setIsLoading(false));
  }, []);

  function _clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  const saveSession = useCallback((userToken, userData) => {
    localStorage.setItem(TOKEN_KEY, userToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    verifiedRef.current = true; // skip verify on next mount check
    setToken(userToken);
    setUser(userData);
    setIsLoading(false); // immediately ready — no need to re-verify
  }, []);

  /**
   * Login — accepts either credentials or a pre-fetched token (e.g. from Google auth).
   * If `token` is passed directly, skip the API call and save the session immediately.
   * MSPK Auth login returns: { success, data: { user_token, user } }
   */
  const login = useCallback(async ({ email, username, password, token: preToken, user: preUser } = {}) => {
    // Short-circuit: Google auth handler already has the token
    if (preToken) {
      saveSession(preToken, preUser || {});
      return preUser || {};
    }

    const res     = await authApi.login({ email, username, password });
    const payload = res.data;

    // MSPK Auth returns: { success, data: { access_token, user } }
    const userToken = payload?.data?.access_token
                   ?? payload?.data?.accessToken
                   ?? payload?.data?.user_token
                   ?? payload?.access_token
                   ?? payload?.accessToken
                   ?? payload?.user_token;
    const userData  = payload?.data?.user ?? payload?.user ?? {};

    if (!userToken) throw new Error(payload?.message || 'No token received from auth service');
    saveSession(userToken, userData);
    return userData;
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

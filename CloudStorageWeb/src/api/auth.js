import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/**
 * Axios instance for MSPK Cloud Storage API.
 * The API base URL defaults to /api for Vite's development proxy.
 *
 * JWT flow:
 *  - After login, MSPK Auth returns user_token stored in localStorage as 'mspk_token'
 *  - Request interceptor auto-attaches: Authorization: Bearer <user_token>
 *  - Backend requireAuth validates via authclient.verifyToken()
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Auto-attach JWT to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mspk_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor with transparent refresh token support
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    // Ignore public auth checks from triggering refresh loops
    const isAuthPath = url.includes('/auth/login') ||
                       url.includes('/auth/register') ||
                       url.includes('/auth/verify-token') ||
                       url.includes('/auth/refresh-token') ||
                       url.includes('/shared/');

    if (status === 401 && !isAuthPath && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('mspk_refresh_token');

      if (!refreshToken) {
        localStorage.removeItem('mspk_token');
        localStorage.removeItem('mspk_refresh_token');
        localStorage.removeItem('mspk_user');
        if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/shared/')) {
          window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await api.post('/auth/refresh-token', { refreshToken });
        const data = res.data?.data || res.data;
        const newAccessToken = data?.access_token || data?.accessToken;
        const newRefreshToken = data?.refresh_token || data?.refreshToken;

        if (!newAccessToken) {
          throw new Error('No access token in refresh response');
        }

        localStorage.setItem('mspk_token', newAccessToken);
        if (newRefreshToken) {
          localStorage.setItem('mspk_refresh_token', newRefreshToken);
        }

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('mspk_token');
        localStorage.removeItem('mspk_refresh_token');
        localStorage.removeItem('mspk_user');
        if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/shared/')) {
          window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          error.response.data = parsed;
        }
      } catch (_) {}
    }

    return Promise.reject(error);
  }
);

// ── Auth API ────────────────────────────────────────────────────────────────

export const authApi = {
  register:            (p)      => api.post('/auth/register', p),
  login:               (p)      => api.post('/auth/login', {
    ...p,
    redirect_uri: p?.redirect_uri || `${window.location.origin}/auth/mfa/callback`,
  }),
  /** Google login: sends id_token to backend, which calls authclient.googleAuth() internally */
  googleLogin:         (idToken, opts = {}) => api.post('/auth/google', {
    id_token: idToken,
    redirect_uri: opts.redirect_uri || `${window.location.origin}/auth/mfa/callback`,
    ...(opts.state ? { state: opts.state } : {}),
  }),
  verifyToken:         (t)      => api.post('/auth/verify-token', { accessToken: t }),
  refreshToken:        (t)      => api.post('/auth/refresh-token', { refreshToken: t }),
  resendVerification:  (e)      => api.post('/auth/resend-verification', { email: e }),
  requestPasswordReset:(e)      => api.post('/auth/request-password-reset', { email: e }),
  exchangeMfaCode:     (code)   => api.post('/auth/mfa/exchange', { code }),
};

// ── User / Profile API ──────────────────────────────────────────────────────

export const userApi = {
  /** GET /api/auth/profile — fetch current user's profile from MSPK Auth */
  getProfile:  ()       => api.get('/auth/profile'),
  /** PATCH /api/auth/profile — update name, username, etc. */
  updateProfile:(data)  => api.patch('/auth/profile', data),
  /** POST /api/auth/request-change-password-link — send password change email */
  changePassword:(email)=> api.post('/auth/request-change-password-link', { email }),
};

// ── User MFA Settings API ───────────────────────────────────────────────────

export const mfaApi = {
  /** GET /api/auth/mfa/status — fetch current MFA configuration status */
  getStatus:           ()       => api.get('/auth/mfa/status'),
  /** POST /api/auth/mfa/setup — initiate TOTP secret and QR code generation */
  setup:               ()       => api.post('/auth/mfa/setup'),
  /** POST /api/auth/mfa/confirm — confirm TOTP setup with 6-digit code */
  confirm:             (code)   => api.post('/auth/mfa/confirm', { code }),
  /** POST /api/auth/mfa/backup-codes/regenerate — generate fresh set of backup codes */
  regenerateBackupCodes:(code)  => api.post('/auth/mfa/backup-codes/regenerate', { code }),
  /** POST /api/auth/mfa/disable — disable MFA with code */
  disable:             (code)   => api.post('/auth/mfa/disable', { code }),
};

export default api;

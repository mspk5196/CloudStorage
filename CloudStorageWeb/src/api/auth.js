import axios from 'axios';

/**
 * Axios instance for MSPK Cloud Storage API.
 * Base URL uses /api which Vite proxies to http://localhost:3001 in dev.
 *
 * JWT flow:
 *  - After login, MSPK Auth returns user_token stored in localStorage as 'mspk_token'
 *  - Request interceptor auto-attaches: Authorization: Bearer <user_token>
 *  - Backend requireAuth validates via authclient.verifyToken()
 */
const api = axios.create({
  baseURL: '/api',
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

// Response interceptor for handling session expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthCheck = url.includes('/auth/verify-token') || url.includes('/auth/login') || url.includes('/shared/');
      if (!isAuthCheck && (error.response?.data?.code === 'INVALID_TOKEN' || error.response?.data?.message?.includes('token'))) {
        localStorage.removeItem('mspk_token');
        localStorage.removeItem('mspk_user');
        if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/shared/')) {
          window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth API ────────────────────────────────────────────────────────────────

export const authApi = {
  register:            (p)      => api.post('/auth/register', p),
  login:               (p)      => api.post('/auth/login', p),
  /** Google login: sends id_token to backend, which calls authclient.googleAuth() internally */
  googleLogin:         (idToken) => api.post('/auth/google', { id_token: idToken }),
  verifyToken:         (t)      => api.post('/auth/verify-token', { accessToken: t }),
  resendVerification:  (e)      => api.post('/auth/resend-verification', { email: e }),
  requestPasswordReset:(e)      => api.post('/auth/request-password-reset', { email: e }),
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

export default api;

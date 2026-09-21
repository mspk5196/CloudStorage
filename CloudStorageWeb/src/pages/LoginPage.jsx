import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../api/auth.js';
import { GoogleLogin } from '@react-oauth/google';


const CloudIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
  </svg>
);
const MailIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);
const AlertIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
  </svg>
);
const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

export default function LoginPage() {
  const { login, token } = useAuth();
  const navigate         = useNavigate();
  const location         = useLocation();

  // Redirect once token is set in context — this fires AFTER React re-renders
  // with the new auth state, preventing the ProtectedRoute race condition.
  useEffect(() => {
    if (token) {
      const searchParams = new URLSearchParams(location.search);
      const redirectParam = searchParams.get('redirect');
      const dest = redirectParam || location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    }
  }, [token, navigate, location]);

  const [form, setForm]         = useState({ email: '', password: '' });
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [showResend, setShowResend] = useState(''); // email address if unverified
  const [resendOk, setResendOk]     = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
    setShowResend('');
    setResendOk(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }

    setLoading(true);
    setError('');
    setShowResend('');
    setResendOk(false);

    try {
      await login({ email: form.email, password: form.password });
      // Redirect is handled by the useEffect above watching token state
    } catch (err) {
      const data = err.response?.data;
      const msg  = data?.message || err.message || 'Login failed. Please try again.';
      const code = data?.code || '';

      // If email not verified — show resend button
      if (code === 'EMAIL_NOT_VERIFIED' || msg.toLowerCase().includes('verif')) {
        setError(msg);
        setShowResend(form.email);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    try {
      await authApi.resendVerification(showResend);
      setResendOk(true);
    } catch { /* silent */ }
    finally { setResendLoading(false); }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError('');
      // Authenticate via backend proxy — authclient secrets stay on the server
      const res = await authApi.googleLogin(credentialResponse.credential);
      const payload = res?.data;
      // Extract token (MSPK returns nested under data.data or data)
      const token = payload?.data?.user_token
                 ?? payload?.data?.access_token
                 ?? payload?.user_token
                 ?? payload?.access_token;
      const refreshToken = payload?.data?.refresh_token
                        ?? payload?.data?.refreshToken
                        ?? payload?.refresh_token
                        ?? payload?.refreshToken;
      const user  = payload?.data?.user ?? payload?.user ?? {};
      if (!token) throw new Error(payload?.message || 'Google login returned no token');
      await login({ token, user, refreshToken });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Google Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-brand-logo" style={{ background: 'transparent', padding: 0 }}>
            <img src="/logo.png" alt="MyStor Logo" style={{ width: 56, height: 56, borderRadius: 14, objectFit: 'contain' }} />
          </div>
          <h1>MyStor</h1>
          <p>Self-hosted cloud storage platform</p>
        </div>

        <div className="glass-card">
          <div className="card-header">
            <h2>Welcome back</h2>
            <p>Sign in to your MyStor account</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          {/* Resend verification — shown when email unverified */}
          {showResend && !resendOk && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResend}
              disabled={resendLoading}
              style={{ marginBottom: 16, gap: 8 }}
            >
              {resendLoading ? <span className="btn-spinner" style={{ borderTopColor: 'var(--text-primary)' }} /> : <MailIcon />}
              {resendLoading ? 'Sending...' : 'Resend verification email'}
            </button>
          )}
          {resendOk && (
            <div className="alert alert-success" style={{ marginBottom: 16 }}>
              <CheckIcon /><span>Verification email sent! Check your inbox.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">Email address</label>
              <div className="input-wrapper">
                <span className="input-icon"><MailIcon /></span>
                <input
                  id="login-email"
                  className="form-input"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="email"
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="input-wrapper">
                <span className="input-icon"><LockIcon /></span>
                <input
                  id="login-password"
                  className="form-input"
                  type="password"
                  name="password"
                  placeholder="Your password"
                  value={form.password}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>
              <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
            </div>

            <button
              id="login-submit"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <span className="btn-spinner" /> : null}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
            </div>
            
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google Login Failed')}
              useOneTap
              theme="filled_black"
              shape="pill"
            />
          </div>
        </div>

        <div className="card-footer">
          Don&apos;t have an account?{' '}
          <Link to="/register">Create account</Link>
        </div>
      </div>
    </div>
  );
}

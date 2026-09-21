import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../api/auth.js';
import { GoogleLogin } from '@react-oauth/google';

// ── Icons ──────────────────────────────────────────────────────────────────
const CloudIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
  </svg>
);
const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4"/>
    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const AtIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/>
    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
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

// ── Password strength helper ───────────────────────────────────────────────
function getStrength(pwd) {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8)  score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score; // 0-4
}

const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthClasses = ['', 'active-weak', 'active-fair', 'active-good', 'active-strong'];

// ── Component ──────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [form, setForm] = useState({
    name: '', username: '', email: '', password: '', confirmPassword: '',
    agree: false,
  });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const strength = getStrength(form.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setError('');
  };

  const validate = () => {
    if (!form.name.trim())     return 'Full name is required.';
    if (!form.username.trim()) return 'Username is required.';
    if (!form.email.trim())    return 'Email is required.';
    if (!form.password)        return 'Password is required.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    if (!form.agree)           return 'You must agree to the terms.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);
    setError('');

    try {
      await register({
        name:     form.name.trim(),
        username: form.username.trim(),
        email:    form.email.trim(),
        password: form.password,
      });
      // Redirect to verify email page with the email pre-filled
      navigate('/verify-email', { state: { email: form.email.trim() } });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError('');
      // Authenticate via backend proxy — authclient secrets stay on the server
      const res = await authApi.googleLogin(credentialResponse.credential);
      const payload = res?.data;
      const token = payload?.data?.user_token
                 ?? payload?.data?.access_token
                 ?? payload?.data?.accessToken
                 ?? payload?.user_token
                 ?? payload?.access_token;
      const refreshToken = payload?.data?.refresh_token
                        ?? payload?.data?.refreshToken
                        ?? payload?.refresh_token
                        ?? payload?.refreshToken;
      const user  = payload?.data?.user ?? payload?.user ?? {};
      if (!token) throw new Error(payload?.message || 'Google login returned no token');
      // Google sign-in doubles as registration — save session directly
      await login({ token, user, refreshToken });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Google Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-container" style={{ maxWidth: 480 }}>
        {/* Brand */}
        <div className="auth-brand">
          <div className="auth-brand-logo" style={{ background: 'transparent', padding: 0 }}>
            <img src="/logo.png" alt="MyStor Logo" style={{ width: 56, height: 56, borderRadius: 14, objectFit: 'contain' }} />
          </div>
          <h1>MyStor</h1>
          <p>Create your account</p>
        </div>

        {/* Card */}
        <div className="glass-card">
          <div className="card-header">
            <h2>Create account</h2>
            <p>Join MyStor today</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Name + Username */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-name">Full name</label>
                <div className="input-wrapper">
                  <span className="input-icon"><UserIcon /></span>
                  <input
                    id="reg-name"
                    className="form-input"
                    type="text"
                    name="name"
                    placeholder="John Doe"
                    value={form.name}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="name"
                    autoFocus
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="reg-username">Username</label>
                <div className="input-wrapper">
                  <span className="input-icon"><AtIcon /></span>
                  <input
                    id="reg-username"
                    className="form-input"
                    type="text"
                    name="username"
                    placeholder="johndoe"
                    value={form.username}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="username"
                  />
                </div>
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label htmlFor="reg-email">Email address</label>
              <div className="input-wrapper">
                <span className="input-icon"><MailIcon /></span>
                <input
                  id="reg-email"
                  className="form-input"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="reg-password">Password</label>
              <div className="input-wrapper">
                <span className="input-icon"><LockIcon /></span>
                <input
                  id="reg-password"
                  className="form-input"
                  type="password"
                  name="password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>
              {form.password && (
                <div className="password-strength">
                  <div className="strength-bar">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className={`strength-segment ${strength >= n ? strengthClasses[strength] : ''}`}
                      />
                    ))}
                  </div>
                  <span className="strength-label">{strengthLabels[strength]}</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label htmlFor="reg-confirm">Confirm password</label>
              <div className="input-wrapper">
                <span className="input-icon"><LockIcon /></span>
                <input
                  id="reg-confirm"
                  className="form-input"
                  type="password"
                  name="confirmPassword"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>
            </div>

            {/* Terms */}
            <div className="checkbox-group">
              <input
                id="reg-agree"
                type="checkbox"
                name="agree"
                checked={form.agree}
                onChange={handleChange}
                disabled={loading}
              />
              <label htmlFor="reg-agree">
                I agree to the{' '}
                <a href="#" className="link">Terms of Service</a>{' '}
                and{' '}
                <a href="#" className="link">Privacy Policy</a>
              </label>
            </div>

            <button
              id="register-submit"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <span className="btn-spinner" /> : null}
              {loading ? 'Creating account...' : 'Create account'}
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
              onError={() => setError('Google Registration Failed')}
              useOneTap
              theme="filled_black"
              shape="pill"
            />
          </div>
        </div>

        <div className="card-footer">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/auth.js';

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
const ArrowLeftIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 19-7-7 7-7"/>
    <path d="M19 12H5"/>
  </svg>
);

export default function ForgotPasswordPage() {
  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [success, setSuccess]   = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Please enter your email address.'); return; }

    setLoading(true);
    setError('');

    try {
      await authApi.requestPasswordReset(email.trim());
      setSuccess(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-container">
        {/* Brand */}
        <div className="auth-brand">
          <div className="auth-brand-logo" style={{ background: 'transparent', padding: 0 }}>
            <img src="/logo.png" alt="MyStor Logo" style={{ width: 56, height: 56, borderRadius: 14, objectFit: 'contain' }} />
          </div>
          <h1>MyStor</h1>
          <p>Reset your password</p>
        </div>

        <div className="glass-card">
          {success ? (
            /* Success state */
            <div style={{ textAlign: 'center' }}>
              <div className="verify-icon" style={{ background: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.3)', color: 'var(--accent-green)' }}>
                <CheckIcon />
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 'var(--space-2)' }}>Check your inbox</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 'var(--space-6)' }}>
                If an account exists for <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>,
                we&apos;ve sent a password reset link.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
                Back to Sign In
              </Link>
            </div>
          ) : (
            /* Form state */
            <>
              <div className="card-header">
                <h2>Forgot password?</h2>
                <p>Enter your email and we&apos;ll send a reset link.</p>
              </div>

              {error && (
                <div className="alert alert-error" role="alert">
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-group">
                  <label htmlFor="forgot-email">Email address</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><MailIcon /></span>
                    <input
                      id="forgot-email"
                      className="form-input"
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(''); }}
                      disabled={loading}
                      autoComplete="email"
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  id="forgot-submit"
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? <span className="btn-spinner" /> : null}
                  {loading ? 'Sending link...' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>

        {!success && (
          <div className="card-footer">
            <Link to="/login" className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ArrowLeftIcon />
              Back to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

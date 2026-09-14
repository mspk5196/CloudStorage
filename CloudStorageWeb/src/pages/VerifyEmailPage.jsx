import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { authApi } from '../api/auth.js';

const MailOpenIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"/>
    <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"/>
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const AlertIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
  </svg>
);

const CloudIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
  </svg>
);

export default function VerifyEmailPage() {
  const location = useLocation();
  const email    = location.state?.email || '';

  const [resending, setResending]     = useState(false);
  const [resendMsg, setResendMsg]     = useState('');
  const [resendError, setResendError] = useState('');

  const handleResend = async () => {
    if (!email) {
      setResendError('Email address not available. Please go back and register again.');
      return;
    }
    setResending(true);
    setResendMsg('');
    setResendError('');

    try {
      await authApi.resendVerification(email);
      setResendMsg('Verification email resent! Please check your inbox.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend. Please try again.';
      setResendError(msg);
    } finally {
      setResending(false);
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
        </div>

        <div className="glass-card" style={{ textAlign: 'center' }}>
          {/* Big email icon */}
          <div className="verify-icon">
            <MailOpenIcon />
          </div>

          <div className="card-header" style={{ marginBottom: 'var(--space-4)' }}>
            <h2>Check your email</h2>
            <p>We&apos;ve sent a verification link to</p>
            {email && <span className="verify-email-addr">{email}</span>}
          </div>

          {/* Steps */}
          <ul className="verify-steps" style={{ textAlign: 'left' }}>
            <li>
              <span className="step-num">1</span>
              Open your email inbox
            </li>
            <li>
              <span className="step-num">2</span>
              Click the &ldquo;Verify Email&rdquo; link
            </li>
            <li>
              <span className="step-num">3</span>
              Return here and sign in
            </li>
          </ul>

          {/* Feedback messages */}
          {resendMsg && (
            <div className="alert alert-success" style={{ textAlign: 'left' }}>
              <CheckIcon />
              <span>{resendMsg}</span>
            </div>
          )}
          {resendError && (
            <div className="alert alert-error" style={{ textAlign: 'left' }}>
              <AlertIcon />
              <span>{resendError}</span>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
              Go to Sign In
            </Link>
            <button
              id="resend-verification-btn"
              type="button"
              className="btn btn-outline"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? <span className="btn-spinner" /> : null}
              {resending ? 'Sending...' : 'Resend verification email'}
            </button>
          </div>

          <p style={{ marginTop: 'var(--space-5)', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Didn&apos;t receive it? Check your spam folder or{' '}
            <Link to="/register" className="link">try registering again</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}

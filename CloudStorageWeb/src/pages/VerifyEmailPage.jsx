import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { authApi } from '../api/auth.js';
import { Card, Button, ThemeToggle } from '../components/ui/index.js';

const MailOpenIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"/>
    <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const AlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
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
    <div className="min-h-screen bg-app text-primary flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/" className="flex items-center gap-2.5 no-underline text-primary">
          <img src="/logo.png" alt="MyStor Logo" className="w-8 h-8 rounded-control object-contain" />
          <span className="font-semibold text-base tracking-tight">MyStor</span>
        </Link>
        <ThemeToggle />
      </div>

      <Card className="max-w-md w-full mx-auto my-6 p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-card bg-accent-soft text-accent-text flex items-center justify-center mx-auto border border-border-default">
          <MailOpenIcon />
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-primary m-0">Check your email</h2>
          <p className="text-xs text-secondary m-0">We&apos;ve sent a verification link to</p>
          {email && <div className="text-xs font-semibold text-accent-text mt-1">{email}</div>}
        </div>

        <ul className="text-left space-y-2.5 list-none p-4 rounded-card bg-subtle border border-border-default m-0 text-xs text-secondary">
          <li className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-accent-soft text-accent-text font-semibold flex items-center justify-center text-[11px] shrink-0">1</span>
            <span>Open your email inbox</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-accent-soft text-accent-text font-semibold flex items-center justify-center text-[11px] shrink-0">2</span>
            <span>Click the &ldquo;Verify Email&rdquo; link</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-accent-soft text-accent-text font-semibold flex items-center justify-center text-[11px] shrink-0">3</span>
            <span>Return here and sign in</span>
          </li>
        </ul>

        {resendMsg && (
          <div className="p-3 rounded-control bg-pill-success-bg border border-success text-pill-success-text text-xs text-left flex items-center gap-2 font-medium">
            <CheckIcon />
            <span>{resendMsg}</span>
          </div>
        )}
        {resendError && (
          <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs text-left flex items-center gap-2 font-medium">
            <AlertIcon />
            <span>{resendError}</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <Link to="/login" className="no-underline">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
          <Button
            id="resend-verification-btn"
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleResend}
            loading={resending}
          >
            {resending ? 'Sending...' : 'Resend verification email'}
          </Button>
        </div>

        <p className="text-xs text-muted m-0">
          Didn&apos;t receive it? Check your spam folder or{' '}
          <Link to="/register" className="text-accent-text hover:underline no-underline font-medium">try registering again</Link>.
        </p>
      </Card>

      <div className="text-center text-[11px] text-muted pb-2">
        MyStor · Developed by{' '}
        <a
          href="https://mspkapps.in"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-text hover:underline no-underline font-medium"
        >
          MSPK Apps
        </a>
      </div>
    </div>
  );
}

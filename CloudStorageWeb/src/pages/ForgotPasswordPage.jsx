import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/auth.js';
import { Card, Button, Input, FormField, ThemeToggle } from '../components/ui/index.js';

const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const ArrowLeftIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
    <div className="min-h-screen bg-app text-primary flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/" className="flex items-center gap-2.5 no-underline text-primary">
          <img src="/logo.png" alt="MyStor Logo" className="w-8 h-8 rounded-control object-contain" />
          <span className="font-semibold text-base tracking-tight">MyStor</span>
        </Link>
        <ThemeToggle />
      </div>

      <Card className="max-w-md w-full mx-auto my-6 p-6 sm:p-8 space-y-5">
        {success ? (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-card bg-pill-success-bg border border-success text-pill-success-text flex items-center justify-center mx-auto">
              <CheckIcon />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-primary mb-1.5 mt-0">Check your inbox</h2>
              <p className="text-xs text-secondary m-0 leading-relaxed">
                If an account exists for <strong className="text-primary">{email}</strong>,
                we&apos;ve sent a password reset link.
              </p>
            </div>
            <Link to="/login" className="no-underline block">
              <Button className="w-full">Back to Sign In</Button>
            </Link>
          </div>
        ) : (
          <>
            <div>
              <h2 className="text-lg font-semibold text-primary m-0">Forgot password?</h2>
              <p className="text-xs text-secondary mt-1 mb-0">Enter your email and we&apos;ll send a reset link.</p>
            </div>

            {error && (
              <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs flex items-center gap-2 font-medium" role="alert">
                <AlertIcon />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField label="Email address" htmlFor="forgot-email">
                <Input
                  id="forgot-email"
                  type="email"
                  name="email"
                  leftIcon={<MailIcon />}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  disabled={loading}
                  autoComplete="email"
                  autoFocus
                />
              </FormField>

              <Button id="forgot-submit" type="submit" className="w-full" loading={loading}>
                {loading ? 'Sending link...' : 'Send reset link'}
              </Button>
            </form>

            <div className="pt-2 text-center">
              <Link to="/login" className="text-xs text-accent-text hover:underline no-underline inline-flex items-center gap-1.5 font-medium">
                <ArrowLeftIcon />
                Back to Sign In
              </Link>
            </div>
          </>
        )}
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

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { authApi } from '../api/auth.js';
import {
  SegmentedToggle,
  Button,
  IconButton,
  Input,
  Checkbox,
  FormField,
  BrandLogo,
} from './ui/index.js';

function getStrength(pwd) {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score;
}

const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColors = ['', 'bg-danger', 'bg-warning', 'bg-accent', 'bg-success'];

const MailIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const LockIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const UserIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const EyeIcon = ({ off = false }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" x2="22" y1="2" y2="22" />
      </>
    ) : (
      <>
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

export default function AuthModal({
  open,
  tab = 'signin',
  redirectTo = null,
  onTabChange,
  onClose,
}) {
  const { login, register, token } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const dialogRef = useRef(null);
  const firstInputRef = useRef(null);
  const googleWrapRef = useRef(null);
  const [googleWidth, setGoogleWidth] = useState(380);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showResend, setShowResend] = useState('');
  const [resendOk, setResendOk] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [regForm, setRegForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    agree: false,
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [mfaStep, setMfaStep] = useState(null);
  const [mfaToken, setMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaQrCode, setMfaQrCode] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [mfaSession, setMfaSession] = useState(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Close & redirect if token becomes available while modal is open
  useEffect(() => {
    if (open && token) {
      const searchParams = new URLSearchParams(location.search);
      const redirectParam = searchParams.get('redirect');
      const dest = redirectTo || redirectParam || location.state?.from?.pathname || '/dashboard';
      onClose?.();
      navigate(dest, { replace: true });
    }
  }, [open, token, redirectTo, location, navigate, onClose]);

  // Body scroll lock + autofocus + ESC + focus trap
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  // Keep Google button exact width of container
  useEffect(() => {
    if (!open) return;
    const el = googleWrapRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.floor(el.clientWidth);
      if (w > 0) setGoogleWidth(Math.min(400, w));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, tab, mfaStep]);

  if (!open) return null;

  const switchTab = (next) => {
    onTabChange?.(next);
    setError('');
    setShowResend('');
    setResendOk(false);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError('');
    setShowResend('');
    setResendOk(false);

    try {
      const res = await login({ email: loginForm.email, password: loginForm.password });

      if (res?.mfa_required) {
        setMfaToken(res.mfa_token);
        setMfaStep('challenge');
        setMfaCode('');
        return;
      }

      if (res?.mfa_setup_required) {
        setMfaToken(res.mfa_token);
        const obRes = await authApi.setupMFAOnboarding({ mfa_token: res.mfa_token });
        const obData = obRes.data?.data || obRes.data;
        setMfaQrCode(obData.qr_code);
        setMfaSecret(obData.secret);
        setMfaStep('onboarding');
        setMfaCode('');
        return;
      }
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.message || err.message || 'Login failed. Please try again.';
      const code = data?.code || '';
      setError(msg);
      if (code === 'EMAIL_NOT_VERIFIED' || msg.toLowerCase().includes('verif')) {
        setShowResend(loginForm.email);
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
    } catch {
      // silent
    } finally {
      setResendLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!regForm.name.trim()) return setError('Full name is required.');
    if (!regForm.username.trim()) return setError('Username is required.');
    if (!regForm.email.trim()) return setError('Email is required.');
    if (!regForm.password) return setError('Password is required.');
    if (regForm.password.length < 8) return setError('Password must be at least 8 characters.');
    if (regForm.password !== regForm.confirmPassword) return setError('Passwords do not match.');
    if (!regForm.agree) return setError('You must agree to the terms.');

    setLoading(true);
    setError('');
    try {
      await register({
        name: regForm.name.trim(),
        username: regForm.username.trim(),
        email: regForm.email.trim(),
        password: regForm.password,
      });
      onClose?.();
      navigate('/verify-email', { state: { email: regForm.email.trim() } });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError('');
      const res = await authApi.googleLogin(credentialResponse.credential);
      const payload = res?.data;

      if (payload?.mfa_required) {
        setMfaToken(payload.mfa_token);
        setMfaStep('challenge');
        setMfaCode('');
        return;
      }

      if (payload?.mfa_setup_required) {
        setMfaToken(payload.mfa_token);
        const obRes = await authApi.setupMFAOnboarding({ mfa_token: payload.mfa_token });
        const obData = obRes.data?.data || obRes.data;
        setMfaQrCode(obData.qr_code);
        setMfaSecret(obData.secret);
        setMfaStep('onboarding');
        setMfaCode('');
        return;
      }

      const accessToken =
        payload?.data?.user_token ??
        payload?.data?.access_token ??
        payload?.data?.accessToken ??
        payload?.user_token ??
        payload?.access_token;
      const refreshToken =
        payload?.data?.refresh_token ??
        payload?.data?.refreshToken ??
        payload?.refresh_token ??
        payload?.refreshToken;
      const userData = payload?.data?.user ?? payload?.user ?? {};
      if (!accessToken) throw new Error(payload?.message || 'Google login returned no token');
      await login({ token: accessToken, user: userData, refreshToken });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Google Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    if (!mfaCode.trim()) return setError('Please enter your authentication code.');
    setLoading(true);
    setError('');
    try {
      const res = await authApi.verifyMFA({ mfa_token: mfaToken, code: mfaCode.trim() });
      const payload = res.data;
      const userToken = payload?.data?.access_token ?? payload?.data?.user_token ?? payload?.access_token ?? payload?.user_token;
      const userRefreshToken = payload?.data?.refresh_token ?? payload?.data?.refreshToken ?? payload?.refresh_token;
      const userData = payload?.data?.user ?? payload?.user ?? {};
      if (!userToken) throw new Error(payload?.message || 'Verification succeeded but no session received');
      await login({ token: userToken, user: userData, refreshToken: userRefreshToken });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'MFA verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOnboarding = async (e) => {
    e.preventDefault();
    if (!mfaCode.trim()) return setError('Please enter the code from your authenticator app.');
    setLoading(true);
    setError('');
    try {
      const res = await authApi.confirmMFAOnboarding({ mfa_token: mfaToken, code: mfaCode.trim() });
      const payload = res.data;
      const dataObj = payload?.data || payload;
      const userToken = dataObj.access_token ?? dataObj.user_token;
      const userRefreshToken = dataObj.refresh_token ?? dataObj.refreshToken;
      const userData = dataObj.user ?? {};
      const codes = dataObj.backup_codes || [];

      if (codes.length > 0) {
        setBackupCodes(codes);
        setMfaSession({ token: userToken, user: userData, refreshToken: userRefreshToken });
        setMfaStep('backup_codes');
      } else {
        if (!userToken) throw new Error('Onboarding failed: no session token received');
        await login({ token: userToken, user: userData, refreshToken: userRefreshToken });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to verify authenticator code');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishBackupCodes = async () => {
    if (!mfaSession?.token) return;
    setLoading(true);
    try {
      await login(mfaSession);
    } catch (err) {
      setError(err.message || 'Failed to complete login');
    } finally {
      setLoading(false);
    }
  };

  const strength = getStrength(regForm.password);

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-end md:items-center justify-center md:p-6 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full md:h-auto md:max-h-[92vh] md:max-w-[880px] bg-surface border border-border-default md:rounded-modal shadow-card-hover overflow-hidden flex flex-col md:grid md:grid-cols-12 ui-sheet-up md:ui-modal-in"
      >
        {/* Left Brand Panel (Desktop) */}
        <div
          className="hidden md:flex md:col-span-5 flex-col justify-between p-8 text-white relative overflow-hidden"
          style={{
            background: 'linear-gradient(155deg, #2563EB 0%, #1D4ED8 52%, #1E3A8A 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-25 blur-2xl"
            style={{ background: 'radial-gradient(circle, #93C5FD, transparent 70%)' }}
          />
          <div className="relative space-y-6">
            <div className="inline-flex items-center gap-3">
              <img src="/logo.png" alt="MyStor" className="w-11 h-11 rounded-[0.875rem] bg-white/15 p-1 object-contain" />
              <div>
                <div className="font-bold text-xl tracking-tight text-white">MyStor</div>
                <div className="text-xs text-white/75">Private Distributed Storage</div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h2 className="text-2xl font-bold text-white leading-tight m-0">
                Your Private Cloud. Your Hardware.
              </h2>
              <p className="text-sm text-white/80 leading-relaxed m-0">
                Turn spare PC drives and home servers into an encrypted private cloud with zero monthly bills.
              </p>
            </div>
          </div>

          <div className="relative space-y-3.5 text-sm text-white/90">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <LockIcon />
              </span>
              <span>AES-256 at-rest physical encryption</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
                  <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
                </svg>
              </span>
              <span>Your hardware, 100% data sovereignty</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </span>
              <span>Zero monthly cloud storage bills</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 flex flex-col justify-between p-6 sm:p-8 overflow-y-auto flex-1">
          <div>
            {/* Mobile brand + close */}
            <div className="flex items-center justify-between mb-5">
              <div className="md:hidden">
                <BrandLogo size="sm" />
              </div>
              <div className="hidden md:block" />
              <IconButton label="Close authentication dialog" size="sm" onClick={onClose}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </IconButton>
            </div>

            {!mfaStep ? (
              <>
                <div className="mb-6">
                  <SegmentedToggle
                    value={tab}
                    onChange={switchTab}
                    fullWidth
                    options={[
                      { value: 'signin', label: 'Sign in' },
                      { value: 'signup', label: 'Create account' },
                    ]}
                  />
                </div>

                <div key={tab} className="ui-tab-fade">
                  <div className="mb-5">
                    <h1 id="auth-modal-title" className="text-2xl font-bold text-primary tracking-[-0.01em] m-0">
                      {tab === 'signin' ? 'Welcome back' : 'Create your account'}
                    </h1>
                    <p className="text-[0.9375rem] text-muted mt-1 mb-0">
                      {tab === 'signin'
                        ? 'Sign in to access your MyStor workspaces and files.'
                        : 'Get started with your self-hosted MyStor workspace.'}
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 p-3.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-[0.875rem] font-medium">
                      {error}
                      {showResend && !resendOk && (
                        <button
                          type="button"
                          onClick={handleResend}
                          disabled={resendLoading}
                          className="block mt-1.5 font-semibold underline cursor-pointer bg-transparent border-none text-inherit p-0"
                        >
                          {resendLoading ? 'Sending…' : 'Resend verification email'}
                        </button>
                      )}
                      {resendOk && <div className="mt-1.5 text-pill-success-text font-semibold">Verification email sent.</div>}
                    </div>
                  )}

                  {tab === 'signin' ? (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <FormField label="Email or Username" required>
                        <Input
                          ref={firstInputRef}
                          type="text"
                          leftIcon={<MailIcon />}
                          value={loginForm.email}
                          onChange={(e) => { setLoginForm((f) => ({ ...f, email: e.target.value })); setError(''); }}
                          placeholder="you@example.com"
                          autoComplete="username"
                        />
                      </FormField>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[0.875rem] font-medium text-primary">
                            Password <span className="text-danger">*</span>
                          </label>
                          <Link
                            to="/forgot-password"
                            onClick={onClose}
                            className="text-[0.875rem] text-accent-text hover:underline no-underline font-medium"
                          >
                            Forgot password?
                          </Link>
                        </div>
                        <Input
                          type={showPwd ? 'text' : 'password'}
                          leftIcon={<LockIcon />}
                          rightElement={
                            <button
                              type="button"
                              onClick={() => setShowPwd((v) => !v)}
                              aria-label={showPwd ? 'Hide password' : 'Show password'}
                              className="p-1 text-muted hover:text-primary cursor-pointer bg-transparent border-none"
                            >
                              <EyeIcon off={showPwd} />
                            </button>
                          }
                          value={loginForm.password}
                          onChange={(e) => { setLoginForm((f) => ({ ...f, password: e.target.value })); setError(''); }}
                          placeholder="••••••••"
                          autoComplete="current-password"
                        />
                      </div>

                      <Button type="submit" loading={loading} className="w-full">
                        {loading ? 'Signing in…' : 'Sign in'}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField label="Full Name" required>
                          <Input
                            ref={firstInputRef}
                            type="text"
                            leftIcon={<UserIcon />}
                            value={regForm.name}
                            onChange={(e) => { setRegForm((f) => ({ ...f, name: e.target.value })); setError(''); }}
                            placeholder="Alex Mercer"
                          />
                        </FormField>
                        <FormField label="Username" required>
                          <Input
                            type="text"
                            leftIcon={<UserIcon />}
                            value={regForm.username}
                            onChange={(e) => { setRegForm((f) => ({ ...f, username: e.target.value })); setError(''); }}
                            placeholder="alexmercer"
                          />
                        </FormField>
                      </div>

                      <FormField label="Email" required>
                        <Input
                          type="email"
                          leftIcon={<MailIcon />}
                          value={regForm.email}
                          onChange={(e) => { setRegForm((f) => ({ ...f, email: e.target.value })); setError(''); }}
                          placeholder="you@example.com"
                        />
                      </FormField>

                      <FormField label="Password" required>
                        <Input
                          type={showRegPwd ? 'text' : 'password'}
                          leftIcon={<LockIcon />}
                          rightElement={
                            <button
                              type="button"
                              onClick={() => setShowRegPwd((v) => !v)}
                              aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                              className="p-1 text-muted hover:text-primary cursor-pointer bg-transparent border-none"
                            >
                              <EyeIcon off={showRegPwd} />
                            </button>
                          }
                          value={regForm.password}
                          onChange={(e) => { setRegForm((f) => ({ ...f, password: e.target.value })); setError(''); }}
                          placeholder="Minimum 8 characters"
                        />
                        {regForm.password && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="flex-1 flex gap-1">
                              {[1, 2, 3, 4].map((n) => (
                                <div
                                  key={n}
                                  className={`h-1 flex-1 rounded-full ${
                                    n <= strength ? strengthColors[strength] : 'bg-subtle border border-border-default'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[0.75rem] text-secondary">{strengthLabels[strength]}</span>
                          </div>
                        )}
                      </FormField>

                      <FormField label="Confirm Password" required>
                        <Input
                          type="password"
                          leftIcon={<LockIcon />}
                          value={regForm.confirmPassword}
                          onChange={(e) => { setRegForm((f) => ({ ...f, confirmPassword: e.target.value })); setError(''); }}
                          placeholder="Re-enter password"
                        />
                      </FormField>

                      <label className="flex items-center gap-2.5 text-[0.8125rem] text-secondary cursor-pointer pt-1">
                        <Checkbox
                          checked={regForm.agree}
                          onChange={(e) => setRegForm((f) => ({ ...f, agree: e.target.checked }))}
                        />
                        <span>
                          I agree to the{' '}
                          <Link to="/terms" onClick={onClose} className="text-accent-text hover:underline no-underline">
                            Terms
                          </Link>{' '}
                          &{' '}
                          <Link to="/privacy" onClick={onClose} className="text-accent-text hover:underline no-underline">
                            Privacy Policy
                          </Link>
                        </span>
                      </label>

                      <Button type="submit" loading={loading} className="w-full">
                        {loading ? 'Creating account…' : 'Create account'}
                      </Button>
                    </form>
                  )}

                  {/* Divider & Google Sign-In */}
                  <div className="my-5 flex items-center gap-3 text-[0.8125rem] text-muted">
                    <div className="flex-1 h-px bg-border-default" />
                    <span className="uppercase tracking-wider text-[0.6875rem] font-medium">or</span>
                    <div className="flex-1 h-px bg-border-default" />
                  </div>

                  <div ref={googleWrapRef} className="w-full flex justify-center overflow-hidden rounded-control min-h-[44px]">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setError('Google Sign-In was cancelled or failed.')}
                      theme={theme === 'dark' ? 'filled_black' : 'outline'}
                      shape="rectangular"
                      size="large"
                      width={String(googleWidth)}
                    />
                  </div>
                </div>
              </>
            ) : mfaStep === 'challenge' ? (
              <form onSubmit={handleVerifyMFA} className="space-y-4">
                <h2 id="auth-modal-title" className="text-xl font-semibold text-primary m-0">
                  Two-Factor Authentication
                </h2>
                <p className="text-sm text-secondary m-0">
                  Enter the 6-digit code from your authenticator app or a backup code.
                </p>
                {error && (
                  <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
                    {error}
                  </div>
                )}
                <Input
                  ref={firstInputRef}
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="000000"
                  autoFocus
                  className="text-center tracking-widest text-lg"
                />
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" className="flex-1" onClick={() => setMfaStep(null)}>
                    Back
                  </Button>
                  <Button type="submit" loading={loading} className="flex-1">
                    Verify
                  </Button>
                </div>
              </form>
            ) : mfaStep === 'onboarding' ? (
              <form onSubmit={handleConfirmOnboarding} className="space-y-4">
                <h2 id="auth-modal-title" className="text-xl font-semibold text-primary m-0">
                  Set Up 2FA
                </h2>
                <p className="text-sm text-secondary m-0">
                  Scan this QR code with your authenticator app, then enter the 6-digit code below.
                </p>
                {error && (
                  <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
                    {error}
                  </div>
                )}
                {mfaQrCode && (
                  <div className="flex justify-center p-4 bg-white rounded-card border border-border-default">
                    <img src={mfaQrCode} alt="MFA QR Code" className="w-40 h-40" />
                  </div>
                )}
                {mfaSecret && (
                  <div className="text-center text-xs text-muted font-mono break-all">
                    Secret: {mfaSecret}
                  </div>
                )}
                <Input
                  ref={firstInputRef}
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="text-center tracking-widest text-lg"
                />
                <Button type="submit" loading={loading} className="w-full">
                  Confirm & Enable 2FA
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                <h2 id="auth-modal-title" className="text-xl font-semibold text-primary m-0">
                  Save Your Backup Codes
                </h2>
                <p className="text-sm text-secondary m-0">
                  Store these codes in a safe place. Each can be used once if you lose access to your authenticator.
                </p>
                <div className="grid grid-cols-2 gap-2 p-4 rounded-card bg-subtle border border-border-default font-mono text-xs text-primary">
                  {backupCodes.map((c, i) => (
                    <div key={i} className="text-center py-1">
                      {c}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      navigator.clipboard.writeText(backupCodes.join('\n'));
                      setCopiedCodes(true);
                    }}
                  >
                    {copiedCodes ? 'Copied!' : 'Copy Codes'}
                  </Button>
                  <Button type="button" loading={loading} className="flex-1" onClick={handleFinishBackupCodes}>
                    Continue
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-border-row text-center text-[0.75rem] text-muted">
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
      </div>
    </div>,
    document.body
  );
}

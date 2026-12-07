import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { authApi } from '../api/auth.js';
import { GoogleLogin } from '@react-oauth/google';
import {
  Card,
  SegmentedToggle,
  Button,
  Input,
  Checkbox,
  FormField,
  ThemeToggle,
} from '../components/ui/index.js';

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

export default function AuthPage({ defaultTab = 'signin' }) {
  const { login, register, token } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState(
    location.pathname === '/register' || defaultTab === 'signup' ? 'signup' : 'signin'
  );

  useEffect(() => {
    if (location.pathname === '/register') setTab('signup');
    else if (location.pathname === '/login') setTab('signin');
  }, [location.pathname]);

  useEffect(() => {
    if (token) {
      const searchParams = new URLSearchParams(location.search);
      const redirectParam = searchParams.get('redirect');
      const dest = redirectParam || location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    }
  }, [token, navigate, location]);

  // Sign In state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [showResend, setShowResend] = useState('');
  const [resendOk, setResendOk] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  // Sign Up state
  const [regForm, setRegForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    agree: false,
  });

  // Shared state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // MFA states
  const [mfaStep, setMfaStep] = useState(null); // null | 'challenge' | 'onboarding' | 'backup_codes'
  const [mfaToken, setMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaQrCode, setMfaQrCode] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [mfaSession, setMfaSession] = useState(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const switchTab = (next) => {
    setTab(next);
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
      const user = payload?.data?.user ?? payload?.user ?? {};
      if (!accessToken) throw new Error(payload?.message || 'Google login returned no token');
      await login({ token: accessToken, user, refreshToken });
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
  const googleWrapRef = useRef(null);
  const [googleWidth, setGoogleWidth] = useState(380);

  useEffect(() => {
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
  }, [mfaStep, tab]);

  return (
    <div className="relative min-h-screen text-primary flex flex-col justify-between p-5 sm:p-8 overflow-x-hidden">
      {/* Subtle radial accent glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-40 dark:opacity-25"
        style={{
          background:
            'radial-gradient(600px circle at 50% 20%, var(--accent-soft), transparent 70%)',
        }}
      />

      {/* Top minimal bar */}
      <div className="max-w-[460px] w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/" className="flex items-center gap-3 no-underline text-primary">
          <img src="/logo.png" alt="MyStor" className="w-9 h-9 rounded-control object-contain" />
          <span className="font-semibold text-[18px] tracking-tight">MyStor</span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Main Unified Auth Card */}
      <Card padding="p-7 sm:p-10" className="max-w-[460px] w-full mx-auto my-auto rounded-modal">
        {!mfaStep ? (
          <>
            <div className="mb-7">
              <SegmentedToggle
                value={tab}
                onChange={switchTab}
                fullWidth
                options={[
                  { value: 'signin', label: 'Sign In' },
                  { value: 'signup', label: 'Create Account' },
                ]}
              />
            </div>

            <div className="mb-6">
              <h1 className="text-[24px] font-bold text-primary tracking-[-0.01em] m-0">
                {tab === 'signin' ? 'Welcome back' : 'Create your account'}
              </h1>
              <p className="text-[14px] text-muted mt-1.5 mb-0">
                {tab === 'signin'
                  ? 'Sign in to access your MyStor workspaces and files.'
                  : 'Get started with your self-hosted MyStor workspace.'}
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-[13.5px] font-medium">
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
                <FormField label="Email or Username">
                  <Input
                    type="text"
                    value={loginForm.email}
                    onChange={(e) => { setLoginForm(f => ({ ...f, email: e.target.value })); setError(''); }}
                    placeholder="you@example.com"
                    autoComplete="username"
                  />
                </FormField>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13.5px] font-medium text-primary">Password</label>
                    <Link to="/forgot-password" className="text-[13.5px] text-accent-text hover:underline no-underline font-medium">
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => { setLoginForm(f => ({ ...f, password: e.target.value })); setError(''); }}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </div>

                <Button type="submit" loading={loading} className="w-full mt-2">
                  {loading ? 'Signing in…' : 'Sign In'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Full Name">
                    <Input
                      type="text"
                      value={regForm.name}
                      onChange={(e) => { setRegForm(f => ({ ...f, name: e.target.value })); setError(''); }}
                      placeholder="Alex Mercer"
                    />
                  </FormField>
                  <FormField label="Username">
                    <Input
                      type="text"
                      value={regForm.username}
                      onChange={(e) => { setRegForm(f => ({ ...f, username: e.target.value })); setError(''); }}
                      placeholder="alexmercer"
                    />
                  </FormField>
                </div>

                <FormField label="Email">
                  <Input
                    type="email"
                    value={regForm.email}
                    onChange={(e) => { setRegForm(f => ({ ...f, email: e.target.value })); setError(''); }}
                    placeholder="you@example.com"
                  />
                </FormField>

                <FormField label="Password">
                  <Input
                    type="password"
                    value={regForm.password}
                    onChange={(e) => { setRegForm(f => ({ ...f, password: e.target.value })); setError(''); }}
                    placeholder="Minimum 8 characters"
                  />
                  {regForm.password && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 flex gap-1">
                        {[1, 2, 3, 4].map(n => (
                          <div key={n} className={`h-1 flex-1 rounded-full ${n <= strength ? strengthColors[strength] : 'bg-subtle border border-border-default'}`} />
                        ))}
                      </div>
                      <span className="text-[11px] text-secondary">{strengthLabels[strength]}</span>
                    </div>
                  )}
                </FormField>

                <FormField label="Confirm Password">
                  <Input
                    type="password"
                    value={regForm.confirmPassword}
                    onChange={(e) => { setRegForm(f => ({ ...f, confirmPassword: e.target.value })); setError(''); }}
                    placeholder="Re-enter password"
                  />
                </FormField>

                <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer pt-1">
                  <Checkbox
                    checked={regForm.agree}
                    onChange={(e) => setRegForm(f => ({ ...f, agree: e.target.checked }))}
                  />
                  <span>I agree to the Terms of Service & Privacy Policy</span>
                </label>

                <Button type="submit" loading={loading} className="w-full">
                  {loading ? 'Creating account…' : 'Create Account'}
                </Button>
              </form>
            )}

            {/* Divider & Google Sign-In */}
            <div className="my-6 flex items-center gap-3 text-[13px] text-muted">
              <div className="flex-1 h-px bg-border-default" />
              <span className="uppercase tracking-wider text-[11px] font-medium">or</span>
              <div className="flex-1 h-px bg-border-default" />
            </div>

            <div ref={googleWrapRef} className="w-full flex justify-center overflow-hidden rounded-control">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google Sign-In was cancelled or failed.')}
                theme={theme === 'dark' ? 'filled_black' : 'outline'}
                shape="rectangular"
                size="large"
                width={String(googleWidth)}
              />
            </div>
          </>
        ) : mfaStep === 'challenge' ? (
          <form onSubmit={handleVerifyMFA} className="space-y-4">
            <h2 className="text-lg font-semibold text-primary m-0">Two-Factor Authentication</h2>
            <p className="text-xs text-secondary m-0">Enter the 6-digit code from your authenticator app or a backup code.</p>
            {error && <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">{error}</div>}
            <Input
              type="text"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="000000"
              autoFocus
              className="text-center tracking-widest text-lg font-mono"
            />
            <div className="flex gap-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={() => { setMfaStep(null); setError(''); }}>
                Back
              </Button>
              <Button type="submit" loading={loading} className="flex-1">
                {loading ? 'Verifying…' : 'Verify'}
              </Button>
            </div>
          </form>
        ) : mfaStep === 'onboarding' ? (
          <form onSubmit={handleConfirmOnboarding} className="space-y-4">
            <h2 className="text-lg font-semibold text-primary m-0">Set Up 2FA</h2>
            <p className="text-xs text-secondary m-0">Scan this QR code in your authenticator app and enter the 6-digit code.</p>
            {error && <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">{error}</div>}
            {mfaQrCode && <img src={mfaQrCode} alt="2FA QR" className="w-40 h-40 mx-auto rounded-card bg-white p-2 border border-border-default" />}
            {mfaSecret && <div className="text-center font-mono text-xs text-secondary select-all">{mfaSecret}</div>}
            <Input
              type="text"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="000000"
              className="text-center tracking-widest text-lg font-mono"
            />
            <Button type="submit" loading={loading} className="w-full">
              {loading ? 'Confirming…' : 'Confirm & Enable'}
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-primary m-0">Save Backup Codes</h2>
            <p className="text-xs text-secondary m-0">Store these recovery codes safely. Each can be used once.</p>
            <div className="grid grid-cols-2 gap-2 p-3 rounded-card bg-subtle border border-border-default font-mono text-xs text-primary">
              {backupCodes.map((c, i) => <div key={i}>{c}</div>)}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => { navigator.clipboard.writeText(backupCodes.join('\n')); setCopiedCodes(true); }}
              >
                {copiedCodes ? 'Copied' : 'Copy Codes'}
              </Button>
              <Button type="button" className="flex-1" onClick={handleFinishBackupCodes}>
                Continue
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Footer */}
      <div className="text-center text-[11px] text-muted pb-2">
        MyStor · Developed by MSPK Apps
      </div>
    </div>
  );
}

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
const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="22" height="22">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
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

  // ── MFA States ──
  const [mfaStep, setMfaStep]         = useState(null); // null | 'challenge' | 'onboarding' | 'backup_codes'
  const [mfaToken, setMfaToken]       = useState('');
  const [mfaCode, setMfaCode]         = useState('');
  const [mfaQrCode, setMfaQrCode]     = useState('');
  const [mfaSecret, setMfaSecret]     = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [mfaSession, setMfaSession]   = useState(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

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
      const res = await login({ email: form.email, password: form.password });
      
      // If MFA Challenge required
      if (res?.mfa_required) {
        setMfaToken(res.mfa_token);
        setMfaStep('challenge');
        setMfaCode('');
        setError('');
        return;
      }

      // If Mandatory MFA Onboarding required
      if (res?.mfa_setup_required) {
        setMfaToken(res.mfa_token);
        setError('');
        try {
          const obRes = await authApi.setupMFAOnboarding({ mfa_token: res.mfa_token });
          const obData = obRes.data?.data || obRes.data;
          setMfaQrCode(obData.qr_code);
          setMfaSecret(obData.secret);
          setMfaStep('onboarding');
          setMfaCode('');
        } catch (obErr) {
          setError(obErr.response?.data?.message || obErr.message || 'Failed to start MFA setup.');
        }
        return;
      }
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

      // Handle MFA from Google login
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

  // ── MFA Submit Handlers ──
  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    if (!mfaCode.trim()) {
      setError('Please enter your authentication code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.verifyMFA({ mfa_token: mfaToken, code: mfaCode.trim() });
      const payload = res.data;
      const userToken = payload?.data?.access_token
                     ?? payload?.data?.user_token
                     ?? payload?.access_token
                     ?? payload?.user_token;
      const userRefreshToken = payload?.data?.refresh_token
                            ?? payload?.data?.refreshToken
                            ?? payload?.refresh_token;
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
    if (!mfaCode.trim()) {
      setError('Please enter the code from your authenticator app.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.confirmMFAOnboarding({ mfa_token: mfaToken, code: mfaCode.trim() });
      const payload = res.data;
      const userToken = payload?.data?.access_token
                     ?? payload?.data?.user_token
                     ?? payload?.access_token
                     ?? payload?.user_token;
      const userRefreshToken = payload?.data?.refresh_token
                            ?? payload?.data?.refreshToken
                            ?? payload?.refresh_token;
      const userData = payload?.data?.user ?? payload?.user ?? {};
      const codes = payload?.data?.backup_codes ?? payload?.backup_codes ?? [];

      if (!userToken) throw new Error(payload?.message || 'Failed to complete setup');

      if (codes && codes.length > 0) {
        setBackupCodes(codes);
        setMfaSession({ token: userToken, user: userData, refreshToken: userRefreshToken });
        setMfaStep('backup_codes');
      } else {
        await login({ token: userToken, user: userData, refreshToken: userRefreshToken });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to confirm MFA setup');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishBackupCodes = async () => {
    if (mfaSession) {
      await login(mfaSession);
    }
  };

  const handleCopyBackupCodes = () => {
    if (!backupCodes.length) return;
    navigator.clipboard.writeText(backupCodes.join('\n'));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2500);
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
          {mfaStep === 'challenge' && (
            <>
              <div className="card-header">
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'var(--accent-blue-subtle)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 12px', color: 'var(--accent-blue)'
                }}>
                  <ShieldIcon />
                </div>
                <h2>Two-Factor Authentication</h2>
                <p>Enter the 6-digit code from your authenticator app, or an 8-character recovery backup code.</p>
              </div>

              {error && (
                <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyMFA} noValidate>
                <div className="form-group">
                  <label htmlFor="mfa-code">Authentication Code</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><LockIcon /></span>
                    <input
                      id="mfa-code"
                      className="form-input"
                      type="text"
                      placeholder="123456 or a1b2c3d4"
                      value={mfaCode}
                      onChange={e => setMfaCode(e.target.value)}
                      disabled={loading}
                      autoFocus
                      autoComplete="one-time-code"
                      style={{ letterSpacing: '2px', fontFamily: 'monospace', fontSize: '1.05rem', textAlign: 'center' }}
                    />
                  </div>
                </div>

                <button
                  id="mfa-verify-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ marginTop: 8 }}
                >
                  {loading ? <span className="btn-spinner" /> : null}
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => { setMfaStep(null); setError(''); }}
                  disabled={loading}
                  style={{ marginTop: 12, width: '100%' }}
                >
                  Cancel & Back to Login
                </button>
              </form>
            </>
          )}

          {mfaStep === 'onboarding' && (
            <>
              <div className="card-header">
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'var(--accent-blue-subtle)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 12px', color: 'var(--accent-blue)'
                }}>
                  <ShieldIcon />
                </div>
                <h2>Setup Two-Factor Authentication</h2>
                <p>Two-factor authentication is required for this account. Scan the QR code below using your authenticator app.</p>
              </div>

              {error && (
                <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '12px 0 20px' }}>
                {mfaQrCode ? (
                  <div style={{ background: '#ffffff', padding: 12, borderRadius: 12, border: '1px solid var(--border-default)', marginBottom: 12 }}>
                    <img src={mfaQrCode} alt="2FA QR Code" style={{ width: 170, height: 170, display: 'block' }} />
                  </div>
                ) : (
                  <div style={{ padding: 24, color: 'var(--text-muted)' }}>Generating QR Code...</div>
                )}

                {mfaSecret && (
                  <div style={{ textAlign: 'center', width: '100%' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Can&apos;t scan? Enter this secret manually:</span>
                    <div style={{
                      marginTop: 4,
                      padding: '6px 12px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 8,
                      fontFamily: 'monospace',
                      fontSize: '0.85rem',
                      letterSpacing: '1px',
                      color: 'var(--accent-blue)',
                      wordBreak: 'break-all'
                    }}>
                      {mfaSecret}
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleConfirmOnboarding} noValidate>
                <div className="form-group">
                  <label htmlFor="mfa-onboarding-code">Enter 6-digit Code to Activate</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><LockIcon /></span>
                    <input
                      id="mfa-onboarding-code"
                      className="form-input"
                      type="text"
                      placeholder="123456"
                      maxLength={8}
                      value={mfaCode}
                      onChange={e => setMfaCode(e.target.value)}
                      disabled={loading}
                      autoFocus
                      autoComplete="one-time-code"
                      style={{ letterSpacing: '4px', fontFamily: 'monospace', fontSize: '1.1rem', textAlign: 'center' }}
                    />
                  </div>
                </div>

                <button
                  id="mfa-onboarding-submit-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  style={{ marginTop: 8 }}
                >
                  {loading ? <span className="btn-spinner" /> : null}
                  {loading ? 'Activating...' : 'Activate & Sign In'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => { setMfaStep(null); setError(''); }}
                  disabled={loading}
                  style={{ marginTop: 12, width: '100%' }}
                >
                  Cancel & Back to Login
                </button>
              </form>
            </>
          )}

          {mfaStep === 'backup_codes' && (
            <>
              <div className="card-header">
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 12px', color: '#10b981'
                }}>
                  <CheckIcon />
                </div>
                <h2>Save Your Recovery Codes</h2>
                <p>Save these one-time recovery codes in a secure place. If you ever lose access to your authenticator, use these codes to log in.</p>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                margin: '16px 0',
                padding: 12,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-default)',
                borderRadius: 10,
              }}>
                {backupCodes.map((c, i) => (
                  <div key={i} style={{
                    fontFamily: 'monospace',
                    fontSize: '0.875rem',
                    padding: '8px 10px',
                    background: 'rgba(0, 0, 0, 0.2)',
                    borderRadius: 6,
                    textAlign: 'center',
                    border: '1px solid rgba(255, 255, 255, 0.06)'
                  }}>
                    {c}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleCopyBackupCodes}
                  style={{ flex: 1, gap: 6 }}
                >
                  {copiedCodes ? <CheckIcon /> : null}
                  {copiedCodes ? 'Copied to Clipboard!' : 'Copy All Codes'}
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleFinishBackupCodes}
                style={{ width: '100%' }}
              >
                I Have Saved My Codes → Proceed to App
              </button>
            </>
          )}

          {!mfaStep && (
            <>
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
            </>
          )}
        </div>

        <div className="card-footer">
          Don&apos;t have an account?{' '}
          <Link to="/register">Create account</Link>
        </div>
      </div>
    </div>
  );
}

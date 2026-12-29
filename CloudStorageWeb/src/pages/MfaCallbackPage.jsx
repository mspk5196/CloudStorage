import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function MfaCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const code = searchParams.get('code');
    if (!code) {
      setError('Missing 2FA verification code.');
      return;
    }

    (async () => {
      try {
        const res = await authApi.exchangeMfaCode(code);
        const payload = res.data;
        const dataObj = payload?.data || payload;
        const userToken =
          dataObj?.access_token ?? dataObj?.accessToken ?? dataObj?.user_token;
        const refreshToken =
          dataObj?.refresh_token ?? dataObj?.refreshToken;
        const userData = dataObj?.user ?? {};

        if (!userToken) {
          throw new Error(payload?.message || 'Verification failed: no session token received.');
        }

        if (!cancelled) {
          saveSession(userToken, userData, refreshToken);
          const next = sessionStorage.getItem('mspk_mfa_redirect') || '/dashboard';
          sessionStorage.removeItem('mspk_mfa_redirect');
          navigate(next, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || '2FA verification failed.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, navigate, saveSession]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
      <div className="w-full max-w-md bg-surface border border-border-default rounded-modal p-8 text-center shadow-card">
        {error ? (
          <>
            <h1 className="text-xl font-bold text-primary mb-2">Verification Failed</h1>
            <p className="text-sm text-danger mb-6">{error}</p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="px-4 py-2 rounded-control bg-accent text-white text-sm font-semibold cursor-pointer border-none"
            >
              Back to Sign In
            </button>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-primary mb-2">Completing Sign In</h1>
            <p className="text-sm text-muted">Verifying your two-factor authentication...</p>
          </>
        )}
      </div>
    </div>
  );
}

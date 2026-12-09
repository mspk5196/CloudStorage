import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { Card, Button, ThemeToggle, BrandLogo } from '../components/ui/index.js';

export default function VerifyTransferPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');
  const [workspaceId, setWorkspaceId] = useState(null);
  const verifiedTokenRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invalid transfer verification token.');
      setLoading(false);
      return;
    }

    if (!user) {
      setStatus('unauthenticated');
      setLoading(false);
      return;
    }

    if (verifiedTokenRef.current === token) {
      return;
    }
    verifiedTokenRef.current = token;

    setLoading(true);
    workspacesApi.acceptTransfer(token)
      .then((res) => {
        setStatus('success');
        setWorkspaceId(res.data?.workspaceId);
      })
      .catch((err) => {
        verifiedTokenRef.current = null;
        setStatus('error');
        setMessage(err.response?.data?.message || 'Failed to accept workspace ownership transfer.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, user]);

  const handleLoginRedirect = () => {
    navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  };

  const handleRegisterRedirect = () => {
    navigate(`/register?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  };

  const handleGoToWorkspace = () => {
    if (workspaceId) {
      navigate(`/workspaces/${workspaceId}`);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-app text-primary flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/" className="no-underline">
          <BrandLogo size="sm" />
        </Link>
        <ThemeToggle />
      </div>

      <Card className="max-w-md w-full mx-auto my-6 p-8 text-center">
        {loading && (
          <div className="space-y-3">
            <div className="w-10 h-10 mx-auto rounded-full border-2 border-accent border-t-transparent animate-spin" />
            <h3 className="text-base font-semibold text-primary m-0">Transferring Ownership…</h3>
            <p className="text-xs text-muted m-0">Please wait while we complete the workspace ownership transfer.</p>
          </div>
        )}

        {!loading && status === 'unauthenticated' && (
          <div className="space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-accent-soft text-accent-text flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-primary m-0">Account Required</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">
              Sign in with your MyStor account, or create a new account using the invited email address to accept ownership of this workspace.
            </p>
            <div className="space-y-2.5">
              <Button className="w-full" onClick={handleLoginRedirect}>
                Sign In to Accept Ownership
              </Button>
              <Button variant="secondary" className="w-full" onClick={handleRegisterRedirect}>
                Create Account &amp; Accept
              </Button>
            </div>
          </div>
        )}

        {!loading && status === 'success' && (
          <div className="space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-pill-success-bg text-pill-success-text flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-primary m-0">Ownership Transferred!</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">
              You are now the owner of this workspace with full Owner permissions.
            </p>
            <Button className="w-full" onClick={handleGoToWorkspace}>
              Go to Workspace
            </Button>
          </div>
        )}

        {!loading && status === 'error' && (
          <div className="space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-pill-danger-bg text-pill-danger-text flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-primary m-0">Transfer Failed</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">{message}</p>
            <Button variant="secondary" className="w-full" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          </div>
        )}
      </Card>

      <div className="text-center text-[11px] text-muted pb-2">
        MyStor · Developed by{' '}
        <a href="https://mspkapps.in" target="_blank" rel="noopener noreferrer" className="text-accent-text hover:underline">
          MSPK Apps
        </a>
      </div>
    </div>
  );
}

import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { Card, Button, ThemeToggle } from '../components/ui/index.js';

export default function VerifyInvitePage() {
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
      setMessage('Invalid verification token.');
      setLoading(false);
      return;
    }

    if (!user) {
      localStorage.setItem('pending_workspace_token', token);
      setStatus('unauthenticated');
      setLoading(false);
      return;
    }

    if (verifiedTokenRef.current === token) {
      return;
    }
    verifiedTokenRef.current = token;

    setLoading(true);
    workspacesApi.verifyInvite(token)
      .then(res => {
        setStatus('success');
        setWorkspaceId(res.data?.workspaceId);
        localStorage.removeItem('pending_workspace_token');
      })
      .catch(err => {
        verifiedTokenRef.current = null;
        setStatus('error');
        setMessage(err.response?.data?.message || 'Failed to verify workspace invitation.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, user]);

  const handleLoginRedirect = () => {
    navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  };

  const handleGoToWorkspace = () => {
    if (workspaceId) {
      navigate(`/workspaces/${workspaceId}/files`);
    } else {
      navigate('/dashboard');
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

      <Card className="max-w-md w-full mx-auto my-6 p-8 text-center">
        {loading && (
          <div className="space-y-3">
            <div className="text-3xl animate-spin inline-block">🔄</div>
            <h3 className="text-base font-semibold text-primary m-0">Verifying Invitation...</h3>
            <p className="text-xs text-muted m-0">Please wait while we activate your membership.</p>
          </div>
        )}

        {!loading && status === 'unauthenticated' && (
          <div className="space-y-4">
            <div className="text-4xl">👋</div>
            <h3 className="text-lg font-semibold text-primary m-0">Sign In Required</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">
              You need to sign in or register an account to accept this workspace invitation.
            </p>
            <Button className="w-full" onClick={handleLoginRedirect}>
              Sign In to Accept
            </Button>
          </div>
        )}

        {!loading && status === 'success' && (
          <div className="space-y-4">
            <div className="text-4xl text-pill-success-text">🎉</div>
            <h3 className="text-lg font-semibold text-primary m-0">Access Activated!</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">
              Your workspace membership has been successfully verified. You can now access the workspace.
            </p>
            <Button className="w-full" onClick={handleGoToWorkspace}>
              Go to Workspace
            </Button>
          </div>
        )}

        {!loading && status === 'error' && (
          <div className="space-y-4">
            <div className="text-4xl text-pill-danger-text">❌</div>
            <h3 className="text-lg font-semibold text-primary m-0">Verification Failed</h3>
            <p className="text-sm text-secondary leading-relaxed m-0">
              {message}
            </p>
            <Button variant="secondary" className="w-full" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          </div>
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

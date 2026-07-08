import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';

export default function VerifyInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'error' | 'unauthenticated'
  const [message, setMessage] = useState('');
  const [workspaceId, setWorkspaceId] = useState(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invalid verification token.');
      setLoading(false);
      return;
    }

    if (!user) {
      // Store token in localStorage so we can accept after login
      localStorage.setItem('pending_workspace_token', token);
      setStatus('unauthenticated');
      setLoading(false);
      return;
    }

    // Call verification API
    workspacesApi.verifyInvite(token)
      .then(res => {
        setStatus('success');
        setWorkspaceId(res.data?.workspaceId);
        // Clear pending token just in case
        localStorage.removeItem('pending_workspace_token');
      })
      .catch(err => {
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
    <div style={{
      minHeight: '80vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      <div style={{
        maxWidth: 420,
        width: '100%',
        background: 'var(--bg-secondary)',
        padding: 32,
        borderRadius: 16,
        boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
        border: '1px solid var(--border-color)',
        textAlign: 'center'
      }}>
        {loading && (
          <div>
            <div style={{
              fontSize: '2rem',
              animation: 'spin 1.5s linear infinite',
              marginBottom: 16
            }}>🔄</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 8 }}>Verifying Invitation...</h3>
            <p style={{ color: 'var(--text-muted)' }}>Please wait while we activate your membership.</p>
          </div>
        )}

        {!loading && status === 'unauthenticated' && (
          <div>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>👋</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 12 }}>Sign In Required</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.95rem', lineHeight: 1.6 }}>
              You need to sign in or register an account to accept this workspace invitation.
            </p>
            <button 
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={handleLoginRedirect}
            >
              Sign In to Accept
            </button>
          </div>
        )}

        {!loading && status === 'success' && (
          <div>
            <div style={{ fontSize: '3rem', color: '#10B981', marginBottom: 16 }}>🎉</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 12 }}>Access Activated!</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.95rem', lineHeight: 1.6 }}>
              Your workspace membership has been successfully verified. You now have Read-Only access.
            </p>
            <button 
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={handleGoToWorkspace}
            >
              Go to Workspace
            </button>
          </div>
        )}

        {!loading && status === 'error' && (
          <div>
            <div style={{ fontSize: '3rem', color: '#EF4444', marginBottom: 16 }}>❌</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 12 }}>Verification Failed</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.95rem', lineHeight: 1.6 }}>
              {message}
            </p>
            <button 
              className="btn btn-outline"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => navigate('/dashboard')}
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

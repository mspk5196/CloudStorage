import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function SharedLinkPage() {
  const { type, shareId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [children, setChildren] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);
  const [accessMode, setAccessMode] = useState('public');

  // Build axios instance — include token if user is logged in
  const token = localStorage.getItem('mspk_token');
  const api = axios.create({
    baseURL: 'http://localhost:3001/api',
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

  useEffect(() => {
    setLoading(true);
    api.get(`/shared/${type}/${shareId}`)
      .then(res => {
        setData(res.data.data);
        setAccessMode(res.data.accessMode || 'public');
        if (type === 'folder') {
          return api.get(`/shared/folder/${shareId}/children`);
        }
      })
      .then(res => {
        if (res) setChildren(res.data.data);
      })
      .catch(err => {
        if (err.response?.status === 401 && err.response?.data?.code === 'AUTH_REQUIRED') {
          setNeedsAuth(true);
        } else {
          setError(err.response?.data?.message || 'Failed to load shared link');
        }
      })
      .finally(() => setLoading(false));
  }, [type, shareId]);

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#0f1117', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
      <div>Loading shared {type}…</div>
    </div>
  );

  if (needsAuth) return (
    <div style={{ minHeight: '100vh', background: '#0f1117', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#1a1d27', border: '1px solid #2d3140', borderRadius: 16, padding: 40, maxWidth: 420, width: '100%', textAlign: 'center' }}>
        <div style={{ width: 60, height: 60, borderRadius: 16, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: 'white' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <h2 style={{ margin: '0 0 8px', color: 'white', fontWeight: 700 }}>Sign in to access</h2>
        <p style={{ color: '#9ca3af', fontSize: '0.875rem', marginBottom: 24 }}>
          This {type} is restricted. Sign in to your MSPK account to view it.
        </p>
        <button
          onClick={() => navigate(`/login?redirect=/shared/${type}/${shareId}`)}
          style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: 'white', border: 'none', borderRadius: 8, fontSize: '0.9375rem', fontWeight: 600, cursor: 'pointer' }}
        >
          Sign in with MSPK
        </button>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', background: '#0f1117', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#1a1d27', border: '1px solid #ef444440', borderRadius: 16, padding: 40, maxWidth: 420, width: '100%', textAlign: 'center' }}>
        <div style={{ color: '#ef4444', fontSize: '1.5rem', marginBottom: 12 }}>⚠️</div>
        <h2 style={{ color: '#ef4444', margin: '0 0 8px' }}>Access Denied</h2>
        <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>{error}</p>
        <button onClick={() => navigate('/dashboard')} style={{ marginTop: 20, padding: '10px 20px', background: 'transparent', border: '1px solid #2d3140', color: '#9ca3af', borderRadius: 8, cursor: 'pointer' }}>
          Go to Dashboard
        </button>
      </div>
    </div>
  );
  if (!data) return null;

  const handleDownload = (fileId = null) => {
    // If it's a folder and we click a file inside it, we'd need a specific file shareId. 
    // Wait, the children only have internal IDs. For this MVP, we will only support downloading the main shared file itself.
    // If we wanted to download a file inside a shared folder, we would need an API like /api/shared/folder/:shareId/download/:fileId
    if (type === 'file') {
      window.open(`http://localhost:3001/api/shared/file/${shareId}/download`, '_blank');
    } else {
      alert("Downloading files inside a shared folder is not fully implemented in this MVP. Please share the specific file to download it.");
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px'
    }}>
      <div style={{
        background: 'var(--bg-secondary)', padding: 30, borderRadius: 12,
        width: '100%', maxWidth: 600, border: '1px solid var(--border-default)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 60, height: 60, borderRadius: 16, background: 'var(--gradient-brand)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'white'
          }}>
            {type === 'folder' ? (
               <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
            ) : (
               <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            )}
          </div>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: 600 }}>
            {type === 'folder' ? data.name : data.file_name}
          </h1>
          {type === 'file' && (
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              {formatBytes(data.file_size)} • {data.file_extension?.toUpperCase()} File
            </p>
          )}
        </div>

        {type === 'file' && (
          <button
            onClick={() => handleDownload()}
            style={{
              width: '100%', padding: '12px', background: 'var(--gradient-brand)',
              color: 'white', border: 'none', borderRadius: 8, fontSize: '0.9375rem', fontWeight: 600,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download File
          </button>
        )}

        {type === 'folder' && children && (
          <div style={{ border: '1px solid var(--border-default)', borderRadius: 8, overflow: 'hidden' }}>
            {children.folders.length === 0 && children.files.length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>This folder is empty.</div>
            )}
            
            {children.folders.map(f => (
              <div key={f.id} style={{
                padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
                borderBottom: '1px solid var(--border-default)', background: 'var(--bg-primary)'
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#60a5fa' }}><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                <div style={{ flex: 1, fontSize: '0.875rem', fontWeight: 500 }}>{f.name}</div>
              </div>
            ))}
            
            {children.files.map(f => (
              <div key={f.id} style={{
                padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
                borderBottom: '1px solid var(--border-default)', background: 'var(--bg-primary)'
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.file_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatBytes(f.file_size)}</div>
                </div>
                <button onClick={() => handleDownload(f.id)} style={{
                  background: 'transparent', border: '1px solid var(--border-default)', color: 'var(--text-primary)',
                  padding: '4px 8px', borderRadius: 6, fontSize: '0.75rem', cursor: 'pointer'
                }}>
                  Download
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

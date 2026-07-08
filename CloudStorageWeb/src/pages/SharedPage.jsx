import React, { useState, useEffect } from 'react';
import { Sidebar } from './DashboardPage.jsx';
import api from '../api/auth.js';

const FileIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);
const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const ShieldIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

const iconBtn = {
  background: 'transparent', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 4,
  display: 'inline-flex', alignItems: 'center',
};

export default function SharedPage() {
  const [data, setData] = useState({ inbound: [], outbound: [] });
  const [activeTab, setActiveTab] = useState('inbound');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    setLoading(true);
    api.get('/files/shared')
      .then(res => setData(res.data?.data || { inbound: [], outbound: [] }))
      .catch(err => setError(err.response?.data?.message || 'Failed to load shared items.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleDownloadFile(file) {
    setDownloading(file.id);
    try {
      // Need to use filesApi, but we have to pass workspaceId.
      // Shared files should return workspaceId as part of their data from the query.
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download`, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      alert(e.response?.data?.message || 'Download failed');
    } finally {
      setDownloading(null);
    }
  }

  async function handleViewFile(file) {
    const ext = file.file_extension?.toLowerCase() || '';
    const isExecutable = ['.exe', '.bat', '.cmd', '.sh', '.msi', '.apk', '.app', '.run', '.bin'].includes(ext);
    if (isExecutable) {
      alert("Security restriction: Executable files cannot be viewed.");
      return;
    }
    
    setDownloading(file.id);
    try {
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download`, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to open file for viewing');
    } finally {
      setDownloading(null);
    }
  }

  const items = activeTab === 'inbound' ? data.inbound : data.outbound;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/shared" />

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 2 }}>Shared Items</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Manage files and folders shared with you, or shared by you.
            </p>
          </div>
        </div>
        
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid var(--border-default)', marginBottom: 24 }}>
          <button 
            onClick={() => setActiveTab('inbound')}
            style={{ 
              background: 'none', border: 'none', padding: '0 0 12px 0', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 600,
              color: activeTab === 'inbound' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'inbound' ? '2px solid var(--text-primary)' : '2px solid transparent'
            }}
          >
            Shared with me
          </button>
          <button 
            onClick={() => setActiveTab('outbound')}
            style={{ 
              background: 'none', border: 'none', padding: '0 0 12px 0', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 600,
              color: activeTab === 'outbound' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'outbound' ? '2px solid var(--text-primary)' : '2px solid transparent'
            }}
          >
            Shared by me
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 48 }}>Loading…</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 14, overflow: 'hidden' }}>
              {items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
                  <div style={{ marginBottom: 16 }}>
                    <ShieldIcon />
                  </div>
                  <div>No shared items found.</div>
                  <div style={{ fontSize: '0.8rem', marginTop: 8 }}>{activeTab === 'inbound' ? 'When someone shares an item with you, it will appear here.' : 'When you share an item, it will appear here.'}</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, width: '40%' }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Workspace</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Access</th>
                      {activeTab === 'inbound' && <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Size</th>}
                      <th style={{ textAlign: 'right', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(f => (
                      <tr key={f.item_type + '_' + f.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '11px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {f.item_type === 'folder' ? (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#60a5fa' }}><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                            ) : (
                              <span style={{ color: '#60a5fa' }}><FileIcon /></span>
                            )}
                            <span style={{ fontWeight: 500, fontSize: '0.8125rem' }}>{f.item_type === 'folder' ? f.name : f.file_name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.workspace_name}</td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <span style={{ background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 600 }}>
                            {f.access_level || 'MIXED'}
                          </span>
                        </td>
                        {activeTab === 'inbound' && <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.item_type === 'file' ? formatBytes(f.file_size) : '--'}</td>}
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            {f.item_type === 'folder' ? (
                              <button 
                                onClick={() => window.open(`/shared/folder/${f.link_share_id}`, '_blank')}
                                style={{ ...iconBtn, color: 'var(--text-accent)' }}
                                title="Open Folder"
                              >
                                <EyeIcon />
                              </button>
                            ) : (
                              <>
                                <button 
                                  onClick={() => handleViewFile(f)} 
                                  style={{ ...iconBtn, color: downloading === f.id ? 'var(--text-muted)' : 'var(--text-accent)' }}
                                  disabled={downloading === f.id}
                                  title="View"
                                >
                                  {downloading === f.id ? <span className="btn-spinner" style={{ width: 14, height: 14, borderWidth: 1 }} /> : <EyeIcon />}
                                </button>
                                <button 
                                  onClick={() => handleDownloadFile(f)} 
                                  style={{ ...iconBtn, color: downloading === f.id ? 'var(--text-muted)' : 'var(--accent-blue)' }}
                                  disabled={downloading === f.id}
                                  title="Download"
                                >
                                  <DownloadIcon />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

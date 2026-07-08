import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { filesApi } from '../api/files.js';

export default function SharedLinkPage() {
  const { type, shareId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [children, setChildren] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);
  const [accessMode, setAccessMode] = useState('public');
  const [accessLevel, setAccessLevel] = useState('READ');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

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
        setAccessLevel(res.data.accessLevel || 'READ');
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

  const handleDownload = async (fileId = null) => {
    try {
      setDownloading(true);
      let url = type === 'file' ? `/shared/file/${shareId}/download` : `/shared/folder/${shareId}/download/${fileId}`;
      const res = await api.get(url, { responseType: 'blob' });
      
      const contentDisposition = res.headers['content-disposition'];
      let filename = 'download';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      }

      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      alert("Download failed: " + (e.response?.data?.message || e.message));
    } finally {
      setDownloading(false);
    }
  };

  const handleUploadFile = async (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setDownloading(true);
    setUploadProgress(1);
    try {
      await filesApi.upload(data.workspace_id, Array.from(e.target.files), data.id, data.device_id, (prog) => {
        if (prog.total) setUploadProgress(Math.round((prog.loaded * 100) / prog.total));
      });
      const res = await api.get(`/shared/folder/${shareId}/children?t=${Date.now()}`);
      setChildren(res.data.data);
    } catch (err) {
      alert("Upload failed: " + (err.response?.data?.message || err.message));
    } finally {
      setDownloading(false);
      setUploadProgress(0);
      e.target.value = null;
    }
  };

  const handleRename = async (fileId, currentName) => {
    const newName = prompt('Enter new name:', currentName);
    if (!newName || newName === currentName) return;
    try {
      // Optimistic update
      setChildren(prev => ({
        ...prev,
        files: prev.files.map(f => f.id === fileId ? { ...f, file_name: newName } : f)
      }));
      await filesApi.rename(data.workspace_id, fileId, newName);
      const res = await api.get(`/shared/folder/${shareId}/children?t=${Date.now()}`);
      setChildren(res.data.data);
    } catch (err) {
      alert("Rename failed: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (fileId, currentName) => {
    if (!confirm(`Are you sure you want to delete ${currentName}?`)) return;
    try {
      // Optimistic update
      setChildren(prev => ({
        ...prev,
        files: prev.files.filter(f => f.id !== fileId)
      }));
      await filesApi.delete(data.workspace_id, fileId);
      const res = await api.get(`/shared/folder/${shareId}/children?t=${Date.now()}`);
      setChildren(res.data.data);
    } catch (err) {
      alert("Delete failed: " + (err.response?.data?.message || err.message));
    }
  };

  const handleBatchDownload = async () => {
    if (selectedFiles.length === 0) return;
    try {
      setDownloading(true);
      const res = await api.post(`/shared/folder/${shareId}/download-batch`, { fileIds: selectedFiles }, { responseType: 'blob' });
      
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `shared_files_${data.name}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setSelectedFiles([]); // clear selection
    } catch (e) {
      alert("Batch download failed");
    } finally {
      setDownloading(false);
    }
  };

  const toggleSelectFile = (fileId) => {
    setSelectedFiles(prev => 
      prev.includes(fileId) ? prev.filter(id => id !== fileId) : [...prev, fileId]
    );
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
            {downloading ? (
               <span className="btn-spinner" style={{ width: 18, height: 18, borderWidth: 2, marginRight: 8 }} />
            ) : (
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            )}
            {downloading ? 'Downloading...' : 'Download File'}
          </button>
        )}

        {type === 'folder' && children && (
          <div style={{ border: '1px solid var(--border-default)', borderRadius: 8, overflow: 'hidden' }}>
            {/* Action Bar for Bulk Selection */}
            {selectedFiles.length > 0 && (
              <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{selectedFiles.length} file(s) selected</span>
                <button
                  onClick={handleBatchDownload}
                  disabled={downloading}
                  style={{
                    padding: '8px 16px', background: 'var(--gradient-brand)', color: 'white', border: 'none', borderRadius: 6,
                    fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
                  }}
                >
                  {downloading ? <span className="btn-spinner" style={{ width: 14, height: 14, borderWidth: 1 }} /> : null}
                  {selectedFiles.length > 1 ? 'Download as ZIP' : 'Download File'}
                </button>
              </div>
            )}
            
            {/* Upload File Button */}
            {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
              <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  {uploadProgress > 0 ? `Uploading: ${uploadProgress}%` : 'You have write access'}
                </span>
                <label style={{
                  padding: '8px 16px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 6,
                  fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload File
                  <input type="file" multiple style={{ display: 'none' }} onChange={handleUploadFile} disabled={downloading} />
                </label>
              </div>
            )}

            {children.folders.length === 0 && children.files.length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>This folder is empty.</div>
            )}
            
            {children.folders.map(f => (
              <div key={f.id} style={{
                padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
                borderBottom: '1px solid var(--border-default)', background: 'var(--bg-primary)'
              }}>
                <div style={{ width: 18 }} /> {/* Empty space for alignment with checkboxes */}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#60a5fa' }}><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                <div style={{ flex: 1, fontSize: '0.875rem', fontWeight: 500 }}>{f.name}</div>
              </div>
            ))}
            
            {children.files.map(f => (
              <div key={f.id} style={{
                padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
                borderBottom: '1px solid var(--border-default)', background: 'var(--bg-primary)',
                cursor: 'pointer'
              }} onClick={() => toggleSelectFile(f.id)}>
                <input 
                  type="checkbox" 
                  checked={selectedFiles.includes(f.id)} 
                  onChange={() => toggleSelectFile(f.id)}
                  onClick={(e) => e.stopPropagation()}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#3b82f6' }}
                />
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.file_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatBytes(f.file_size)}</div>
                </div>
                
                {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                  <div style={{ display: 'flex', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleRename(f.id, f.file_name)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} title="Rename">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    {(accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                      <button onClick={() => handleDelete(f.id, f.file_name)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--accent-red)' }} title="Delete">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    )}
                  </div>
                )}
                
                <button 
                  onClick={(e) => { e.stopPropagation(); handleDownload(f.id); }} 
                  disabled={downloading}
                  style={{
                    background: 'transparent', border: '1px solid var(--border-default)', color: 'var(--text-primary)',
                    padding: '4px 8px', borderRadius: 6, fontSize: '0.75rem', cursor: 'pointer',
                    opacity: downloading ? 0.5 : 1
                  }}
                >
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

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/auth.js';
import { filesApi } from '../api/files.js';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatExpiry(expiresAt) {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return { label: 'Expired', tone: '#ef4444' };
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (hours < 24) return { label: `Expires in ${Math.max(1, hours)}h`, tone: '#ef4444' };
  if (days <= 7) return { label: `Expires in ${days}d`, tone: '#f59e0b' };
  return { label: `Expires ${new Date(expiresAt).toLocaleDateString()}`, tone: '#94a3b8' };
}

function getPreviewKind(file) {
  if (!file) return 'none';
  const ext = (file.file_extension || file.file_name?.split('.').pop() || '').toLowerCase().replace(/^\./, '');
  const mime = (file.mime_type || '').toLowerCase();
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime.startsWith('video/') || ['mp4', 'webm'].includes(ext)) return 'video';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg'].includes(ext)) return 'audio';
  if (mime.startsWith('text/') || ['txt', 'md', 'json', 'csv', 'xml', 'js', 'ts', 'jsx', 'tsx', 'py', 'log'].includes(ext)) return 'text';
  return 'none';
}

const ACCESS_META = {
  READ: { label: 'Viewer', bg: 'rgba(59,130,246,0.14)', color: '#60a5fa', border: 'rgba(59,130,246,0.35)' },
  WRITE: { label: 'Editor', bg: 'rgba(245,158,11,0.14)', color: '#fbbf24', border: 'rgba(245,158,11,0.35)' },
  FULL: { label: 'Full Access', bg: 'rgba(16,185,129,0.14)', color: '#34d399', border: 'rgba(16,185,129,0.35)' },
  OWNER: { label: 'Owner', bg: 'rgba(139,92,246,0.14)', color: '#a78bfa', border: 'rgba(139,92,246,0.35)' },
};

export default function SharedLinkPage() {
  const { type, shareId } = useParams();
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [data, setData] = useState(null);
  const [children, setChildren] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([]); // [{ id, name }]
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);

  // Password gate
  const [needsPassword, setNeedsPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [activePassword, setActivePassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [accessLevel, setAccessLevel] = useState('READ');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Inline preview state
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewText, setPreviewText] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFile, setPreviewFile] = useState(null); // for folder file preview modal

  // Inline rename / delete modals
  const [renameTarget, setRenameTarget] = useState(null); // { id, name }
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }
  const [actionError, setActionError] = useState('');

  const isLoggedIn = !!localStorage.getItem('token');

  const pwHeaders = activePassword ? { 'x-link-password': activePassword } : {};
  const currentSubFolderId = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].id : null;

  const loadContent = useCallback(async (pw = activePassword, subFolderId = null) => {
    setLoading(true);
    setError('');
    setPasswordError('');
    const headers = pw ? { 'x-link-password': pw } : {};

    try {
      // Fetch safe metadata first for rich pre-auth / password context
      try {
        const metaRes = await api.get(`/shared/${type}/${shareId}/meta`);
        if (metaRes.data?.data) setMeta(metaRes.data.data);
      } catch (_) {}

      const res = await api.get(`/shared/${type}/${shareId}`, { headers });
      setData(res.data.data);
      setAccessLevel(res.data.accessLevel || 'READ');
      setNeedsPassword(false);
      setNeedsAuth(false);

      if (type === 'folder') {
        const q = subFolderId ? `?subFolderId=${subFolderId}` : '';
        const childRes = await api.get(`/shared/folder/${shareId}/children${q}`, { headers });
        setChildren(childRes.data.data);
      }
    } catch (err) {
      const code = err.response?.data?.code;
      if (err.response?.status === 401 && code === 'AUTH_REQUIRED') {
        setNeedsAuth(true);
      } else if (err.response?.status === 401 && code === 'LINK_PASSWORD_REQUIRED') {
        setNeedsPassword(true);
        if (pw) setPasswordError('Incorrect password. Please try again.');
      } else {
        setError(err.response?.data?.message || 'Failed to load shared link');
      }
    } finally {
      setLoading(false);
    }
  }, [type, shareId, activePassword]);

  useEffect(() => {
    loadContent('', null);
  }, [type, shareId]);

  // Auto-load inline preview when a file is opened directly
  useEffect(() => {
    if (type !== 'file' || !data) return;
    const kind = getPreviewKind(data);
    if (kind === 'none') return;

    let revokedUrl = null;
    setPreviewLoading(true);
    api.get(`/shared/file/${shareId}/download?inline=true`, {
      responseType: kind === 'text' ? 'text' : 'blob',
      headers: pwHeaders,
    })
      .then(res => {
        if (kind === 'text') {
          setPreviewText(typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2));
        } else {
          const url = URL.createObjectURL(res.data);
          revokedUrl = url;
          setPreviewUrl(url);
        }
      })
      .catch(() => {})
      .finally(() => setPreviewLoading(false));

    return () => {
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [type, data, shareId, activePassword]);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordInput) return;
    setActivePassword(passwordInput);
    loadContent(passwordInput, currentSubFolderId);
  };

  const handleOpenSubfolder = async (folder) => {
    const nextCrumbs = [...breadcrumbs, { id: folder.id, name: folder.name }];
    setBreadcrumbs(nextCrumbs);
    setSelectedFiles([]);
    try {
      const res = await api.get(`/shared/folder/${shareId}/children?subFolderId=${folder.id}`, { headers: pwHeaders });
      setChildren(res.data.data);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to open subfolder');
    }
  };

  const handleBreadcrumbClick = async (idx) => {
    const nextCrumbs = idx < 0 ? [] : breadcrumbs.slice(0, idx + 1);
    setBreadcrumbs(nextCrumbs);
    setSelectedFiles([]);
    const targetId = nextCrumbs.length > 0 ? nextCrumbs[nextCrumbs.length - 1].id : null;
    try {
      const q = targetId ? `?subFolderId=${targetId}` : '';
      const res = await api.get(`/shared/folder/${shareId}/children${q}`, { headers: pwHeaders });
      setChildren(res.data.data);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to load folder');
    }
  };

  const handleDownload = async (fileId = null) => {
    try {
      setDownloading(true);
      const q = currentSubFolderId ? `?subFolderId=${currentSubFolderId}` : '';
      const url = type === 'file'
        ? `/shared/file/${shareId}/download`
        : `/shared/folder/${shareId}/download/${fileId}${q}`;
      const res = await api.get(url, { responseType: 'blob', headers: pwHeaders });

      const contentDisposition = res.headers['content-disposition'];
      let filename = (type === 'file' ? data?.file_name : null) || 'download';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = decodeURIComponent(match[1]);
      }

      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      setActionError('Download failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setDownloading(false);
    }
  };

  const handlePreviewFolderFile = async (file) => {
    const kind = getPreviewKind(file);
    if (kind === 'none') {
      handleDownload(file.id);
      return;
    }
    setPreviewFile({ ...file, kind, loading: true, url: null, text: null });
    try {
      const q = currentSubFolderId ? `?inline=true&subFolderId=${currentSubFolderId}` : '?inline=true';
      const res = await api.get(`/shared/folder/${shareId}/download/${file.id}${q}`, {
        responseType: kind === 'text' ? 'text' : 'blob',
        headers: pwHeaders,
      });
      if (kind === 'text') {
        setPreviewFile({ ...file, kind, loading: false, text: typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2) });
      } else {
        setPreviewFile({ ...file, kind, loading: false, url: URL.createObjectURL(res.data) });
      }
    } catch (err) {
      setPreviewFile(null);
      setActionError('Preview failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleUploadFile = async (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setDownloading(true);
    setUploadProgress(1);
    setActionError('');
    try {
      const targetFolder = currentSubFolderId || data.id;
      await filesApi.upload(data.workspace_id, Array.from(e.target.files), targetFolder, data.device_id, (prog) => {
        if (prog.total) setUploadProgress(Math.round((prog.loaded * 100) / prog.total));
      });
      const q = currentSubFolderId ? `?subFolderId=${currentSubFolderId}&t=${Date.now()}` : `?t=${Date.now()}`;
      const res = await api.get(`/shared/folder/${shareId}/children${q}`, { headers: pwHeaders });
      setChildren(res.data.data);
    } catch (err) {
      setActionError('Upload failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setDownloading(false);
      setUploadProgress(0);
      e.target.value = null;
    }
  };

  const confirmRename = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim() || renameValue.trim() === renameTarget.name) {
      setRenameTarget(null);
      return;
    }
    try {
      await filesApi.rename(data.workspace_id, renameTarget.id, renameValue.trim());
      setChildren(prev => ({
        ...prev,
        files: prev.files.map(f => f.id === renameTarget.id ? { ...f, file_name: renameValue.trim() } : f),
      }));
      setRenameTarget(null);
    } catch (err) {
      setActionError('Rename failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await filesApi.delete(data.workspace_id, deleteTarget.id);
      setChildren(prev => ({
        ...prev,
        files: prev.files.filter(f => f.id !== deleteTarget.id),
      }));
      setDeleteTarget(null);
    } catch (err) {
      setActionError('Delete failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleBatchDownload = async () => {
    if (selectedFiles.length === 0) return;
    try {
      setDownloading(true);
      const res = await api.post(
        `/shared/folder/${shareId}/download-batch`,
        { fileIds: selectedFiles },
        { responseType: 'blob', headers: pwHeaders }
      );
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `shared_files_${data.name}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      setSelectedFiles([]);
    } catch (e) {
      setActionError('Batch download failed');
    } finally {
      setDownloading(false);
    }
  };

  const toggleSelectFile = (fileId) => {
    setSelectedFiles(prev => prev.includes(fileId) ? prev.filter(id => id !== fileId) : [...prev, fileId]);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm">Loading shared {type}…</div>
        </div>
      </div>
    );
  }

  // Password gate
  if (needsPassword) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <form onSubmit={handlePasswordSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div className="text-center">
            <h2 className="text-lg font-bold text-white">Password Protected</h2>
            <p className="text-sm text-slate-400 mt-1">
              {meta?.itemName ? `"${meta.itemName}"` : `This ${type}`} requires a password to open.
            </p>
            {meta?.workspaceName && (
              <p className="text-xs text-slate-500 mt-1">Workspace: {meta.workspaceName}</p>
            )}
          </div>
          {passwordError && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-center">
              {passwordError}
            </div>
          )}
          <input
            type="password"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            placeholder="Enter link password"
            autoFocus
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm hover:opacity-95 transition"
          >
            Unlock {type === 'folder' ? 'Folder' : 'File'} →
          </button>
        </form>
      </div>
    );
  }

  // Restricted / Auth required
  if (needsAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white flex items-center justify-center mx-auto">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {meta?.itemName ? meta.itemName : 'Sign in to access'}
            </h2>
            {meta?.workspaceName && (
              <div className="text-xs text-blue-400 mt-1">Workspace: {meta.workspaceName}</div>
            )}
            <p className="text-sm text-slate-400 mt-2">
              This {type} is restricted. Sign in with your MSPK account to view it.
            </p>
          </div>
          <button
            onClick={() => navigate(`/login?redirect=/shared/${type}/${shareId}`)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold text-sm hover:opacity-95 transition"
          >
            Sign in with MSPK →
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-lg font-bold text-red-400">Access Unavailable</h2>
          <p className="text-sm text-slate-400">{error}</p>
          <button
            onClick={() => navigate(isLoggedIn ? '/dashboard' : '/login')}
            className="px-5 py-2 rounded-xl border border-slate-700 text-slate-300 text-sm hover:bg-slate-800 transition"
          >
            {isLoggedIn ? 'Go to Dashboard' : 'Sign In'}
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const badge = ACCESS_META[accessLevel] || ACCESS_META.READ;
  const expiry = formatExpiry(meta?.expiresAt || data.link_expires_at);
  const fileKind = type === 'file' ? getPreviewKind(data) : 'none';
  const maxDl = meta?.maxDownloads ?? data.link_max_downloads;
  const dlCount = meta?.downloadCount ?? data.link_download_count ?? 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
            M
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-tight">MSPK Cloud Storage</div>
            <div className="text-[11px] text-slate-400">Shared {type === 'folder' ? 'Folder' : 'File'}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn ? (
            <button
              onClick={() => navigate(data.workspace_id ? `/workspaces/${data.workspace_id}/files` : '/shared')}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
            >
              Open in Files →
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate(`/login?redirect=/shared/${type}/${shareId}`)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-medium transition"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition hidden sm:inline-flex"
              >
                Sign up free
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Two-Column Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Context Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                {type === 'folder' ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                  </svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base font-bold text-white break-words">
                  {type === 'folder' ? data.name : data.file_name}
                </h1>
                {type === 'file' && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatBytes(data.file_size)} {data.file_extension ? `• ${data.file_extension.toUpperCase()}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3.5 space-y-2.5 text-xs">
              {meta?.workspaceName && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Workspace</span>
                  <span className="font-medium text-slate-200">{meta.workspaceName}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Access Level</span>
                <span
                  className="px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}
                >
                  {badge.label}
                </span>
              </div>
              {expiry && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Validity</span>
                  <span className="font-medium" style={{ color: expiry.tone }}>⏳ {expiry.label}</span>
                </div>
              )}
              {maxDl != null && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Downloads</span>
                  <span className="font-medium text-slate-200">{Math.max(0, maxDl - dlCount)} / {maxDl} left</span>
                </div>
              )}
              {activePassword && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Protection</span>
                  <span className="text-emerald-400 font-medium">🔒 Unlocked</span>
                </div>
              )}
            </div>

            {type === 'file' && (
              <button
                onClick={() => handleDownload()}
                disabled={downloading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-50"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                {downloading ? 'Preparing download…' : 'Download File'}
              </button>
            )}
          </div>
        </aside>

        {/* Content Panel */}
        <section className="lg:col-span-8 space-y-4">
          {actionError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between">
              <span>{actionError}</span>
              <button onClick={() => setActionError('')} className="text-red-300 hover:text-white ml-3">✕</button>
            </div>
          )}

          {/* FILE PREVIEW */}
          {type === 'file' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden min-h-[380px] flex flex-col">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Preview</span>
                <span className="truncate max-w-[260px] text-slate-300 font-medium">{data.file_name}</span>
              </div>
              <div className="flex-1 flex items-center justify-center p-4 bg-slate-950/60">
                {fileKind === 'none' ? (
                  <div className="text-center space-y-3 py-12">
                    <div className="text-4xl">📄</div>
                    <div className="text-sm text-slate-300 font-medium">Inline preview is not available for this file type</div>
                    <button
                      onClick={() => handleDownload()}
                      disabled={downloading}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                    >
                      Download to View
                    </button>
                  </div>
                ) : previewLoading ? (
                  <div className="text-xs text-slate-400">Loading preview…</div>
                ) : fileKind === 'image' && previewUrl ? (
                  <img src={previewUrl} alt={data.file_name} className="max-h-[70vh] max-w-full rounded-lg object-contain" />
                ) : fileKind === 'pdf' && previewUrl ? (
                  <iframe src={previewUrl} title={data.file_name} className="w-full h-[70vh] rounded-lg border border-slate-800 bg-white" />
                ) : fileKind === 'video' && previewUrl ? (
                  <video src={previewUrl} controls className="max-h-[70vh] w-full rounded-lg" />
                ) : fileKind === 'audio' && previewUrl ? (
                  <audio src={previewUrl} controls className="w-full max-w-md" />
                ) : fileKind === 'text' && previewText !== null ? (
                  <pre className="w-full max-h-[70vh] overflow-auto text-xs text-slate-200 bg-slate-950 p-4 rounded-lg border border-slate-800 whitespace-pre-wrap">
                    {previewText}
                  </pre>
                ) : (
                  <div className="text-xs text-slate-500">Preview unavailable. Use Download to open this file.</div>
                )}
              </div>
            </div>
          )}

          {/* FOLDER CONTENTS */}
          {type === 'folder' && children && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              {/* Breadcrumb + Upload Toolbar */}
              <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/90">
                <div className="flex items-center gap-1.5 text-xs flex-wrap">
                  <button
                    onClick={() => handleBreadcrumbClick(-1)}
                    className={`font-semibold hover:text-blue-400 transition ${breadcrumbs.length === 0 ? 'text-white' : 'text-slate-400'}`}
                  >
                    {data.name}
                  </button>
                  {breadcrumbs.map((b, i) => (
                    <React.Fragment key={b.id}>
                      <span className="text-slate-600">/</span>
                      <button
                        onClick={() => handleBreadcrumbClick(i)}
                        className={`font-semibold hover:text-blue-400 transition ${i === breadcrumbs.length - 1 ? 'text-white' : 'text-slate-400'}`}
                      >
                        {b.name}
                      </button>
                    </React.Fragment>
                  ))}
                </div>

                {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                  <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer flex items-center gap-1.5 transition">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    {uploadProgress > 0 ? `Uploading ${uploadProgress}%` : 'Upload Files'}
                    <input type="file" multiple className="hidden" onChange={handleUploadFile} disabled={downloading} />
                  </label>
                )}
              </div>

              {/* Bulk selection bar */}
              {selectedFiles.length > 0 && (
                <div className="px-4 py-2.5 bg-blue-500/10 border-b border-blue-500/20 flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-300">{selectedFiles.length} file(s) selected</span>
                  <button
                    onClick={handleBatchDownload}
                    disabled={downloading}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  >
                    {selectedFiles.length > 1 ? 'Download as ZIP' : 'Download Selected'}
                  </button>
                </div>
              )}

              {/* Empty */}
              {children.folders.length === 0 && children.files.length === 0 && (
                <div className="p-10 text-center text-sm text-slate-500">This folder is empty.</div>
              )}

              {/* Subfolders */}
              {children.folders.map(f => (
                <div
                  key={`fd-${f.id}`}
                  onClick={() => handleOpenSubfolder(f)}
                  className="px-4 py-3 border-b border-slate-800/80 flex items-center gap-3 hover:bg-slate-800/40 cursor-pointer transition"
                >
                  <div className="w-4" />
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-blue-400 shrink-0">
                    <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                  </svg>
                  <span className="flex-1 text-sm font-medium text-slate-200 truncate">{f.name}</span>
                  <span className="text-slate-500 text-xs">Open →</span>
                </div>
              ))}

              {/* Files */}
              {children.files.map(f => (
                <div
                  key={`fl-${f.id}`}
                  onClick={() => toggleSelectFile(f.id)}
                  className="px-4 py-3 border-b border-slate-800/80 flex items-center gap-3 hover:bg-slate-800/40 cursor-pointer transition"
                >
                  <input
                    type="checkbox"
                    checked={selectedFiles.includes(f.id)}
                    onChange={() => toggleSelectFile(f.id)}
                    onClick={e => e.stopPropagation()}
                    className="w-4 h-4 accent-blue-500 cursor-pointer"
                  />
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400 shrink-0">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-200 truncate">{f.file_name}</div>
                    <div className="text-[11px] text-slate-500">{formatBytes(f.file_size)}</div>
                  </div>

                  <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                    {getPreviewKind(f) !== 'none' && (
                      <button
                        onClick={() => handlePreviewFolderFile(f)}
                        className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        View
                      </button>
                    )}
                    <button
                      onClick={() => handleDownload(f.id)}
                      disabled={downloading}
                      className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                    >
                      Download
                    </button>
                    {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                      <button
                        onClick={() => { setRenameTarget({ id: f.id, name: f.file_name }); setRenameValue(f.file_name); }}
                        className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
                        title="Rename"
                      >
                        ✏️
                      </button>
                    )}
                    {(accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                      <button
                        onClick={() => setDeleteTarget({ id: f.id, name: f.file_name })}
                        className="p-1.5 rounded-md text-red-400 hover:bg-red-500/10"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Folder File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewFile(null)}>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold text-white truncate">{previewFile.file_name}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDownload(previewFile.id)} className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                  Download
                </button>
                <button onClick={() => setPreviewFile(null)} className="text-slate-400 hover:text-white text-sm px-2">✕</button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-950">
              {previewFile.loading ? (
                <div className="text-xs text-slate-400">Loading preview…</div>
              ) : previewFile.kind === 'image' ? (
                <img src={previewFile.url} alt={previewFile.file_name} className="max-h-[72vh] max-w-full object-contain rounded" />
              ) : previewFile.kind === 'pdf' ? (
                <iframe src={previewFile.url} title={previewFile.file_name} className="w-full h-[72vh] bg-white rounded" />
              ) : previewFile.kind === 'video' ? (
                <video src={previewFile.url} controls className="max-h-[72vh] w-full rounded" />
              ) : previewFile.kind === 'audio' ? (
                <audio src={previewFile.url} controls className="w-full max-w-md" />
              ) : (
                <pre className="w-full text-xs text-slate-200 whitespace-pre-wrap">{previewFile.text}</pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setRenameTarget(null)}>
          <form onSubmit={confirmRename} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white">Rename File</h3>
            <input
              type="text"
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRenameTarget(null)} className="px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300">Cancel</button>
              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white">Delete File</h3>
            <p className="text-xs text-slate-400">Are you sure you want to delete <strong className="text-slate-200">{deleteTarget.name}</strong>?</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300">Cancel</button>
              <button onClick={confirmDelete} className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/auth.js';
import { filesApi } from '../api/files.js';
import {
  Card,
  Button,
  IconButton,
  Input,
  Checkbox,
  StatusPill,
  Modal,
  ConfirmDialog,
  ThemeToggle,
} from '../components/ui/index.js';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatExpiry(expiresAt) {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return { label: 'Expired', variant: 'danger' };
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (hours < 24) return { label: `Expires in ${Math.max(1, hours)}h`, variant: 'danger' };
  if (days <= 7) return { label: `Expires in ${days}d`, variant: 'warning' };
  return { label: `Expires ${new Date(expiresAt).toLocaleDateString()}`, variant: 'neutral' };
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

const LockOpenIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
  </svg>
);

const FileDocIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
  </svg>
);

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const ACCESS_META = {
  READ: { label: 'Viewer', variant: 'info' },
  WRITE: { label: 'Editor', variant: 'warning' },
  FULL: { label: 'Full Access', variant: 'success' },
  OWNER: { label: 'Owner', variant: 'info' },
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
    setBreadcrumbs([]);
    setActionError('');
    setSelectedFiles([]);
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
    setActionError('');
    try {
      const res = await api.get(`/shared/folder/${shareId}/children?subFolderId=${folder.id}`, { headers: pwHeaders });
      setBreadcrumbs(prev => [...prev, { id: folder.id, name: folder.name }]);
      setSelectedFiles([]);
      setChildren(res.data.data);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to open subfolder');
    }
  };

  const handleBreadcrumbClick = async (idx) => {
    setActionError('');
    const nextCrumbs = idx < 0 ? [] : breadcrumbs.slice(0, idx + 1);
    const targetId = nextCrumbs.length > 0 ? nextCrumbs[nextCrumbs.length - 1].id : null;
    try {
      const q = targetId ? `?subFolderId=${targetId}` : '';
      const res = await api.get(`/shared/folder/${shareId}/children${q}`, { headers: pwHeaders });
      setBreadcrumbs(nextCrumbs);
      setSelectedFiles([]);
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
      <div className="min-h-screen bg-app text-secondary flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm">Loading shared {type}…</div>
        </div>
      </div>
    );
  }

  // Password gate
  if (needsPassword) {
    return (
      <div className="min-h-screen bg-app text-primary flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8">
          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div className="w-14 h-14 rounded-card bg-accent-soft border border-border-focus text-accent-text flex items-center justify-center mx-auto">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold text-primary m-0">Password Protected</h2>
              <p className="text-sm text-secondary mt-1 mb-0">
                {meta?.itemName ? `"${meta.itemName}"` : `This ${type}`} requires a password to open.
              </p>
              {meta?.workspaceName && (
                <p className="text-xs text-muted mt-1 mb-0">Workspace: {meta.workspaceName}</p>
              )}
            </div>
            {passwordError && (
              <div className="text-xs text-pill-danger-text bg-pill-danger-bg border border-danger rounded-control px-3 py-2 text-center font-medium">
                {passwordError}
              </div>
            )}
            <Input
              type="password"
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              placeholder="Enter link password"
              autoFocus
            />
            <Button type="submit" className="w-full">
              Unlock {type === 'folder' ? 'Folder' : 'File'} →
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Restricted / Auth required
  if (needsAuth) {
    return (
      <div className="min-h-screen bg-app text-primary flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-card bg-accent-soft text-accent-text flex items-center justify-center mx-auto border border-border-focus">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-primary m-0">
              {meta?.itemName ? meta.itemName : 'Sign in to access'}
            </h2>
            {meta?.workspaceName && (
              <div className="text-xs text-accent-text mt-1">Workspace: {meta.workspaceName}</div>
            )}
            <p className="text-sm text-secondary mt-2 mb-0">
              This {type} is restricted. Sign in with your MSPK account to view it.
            </p>
          </div>
          <Button className="w-full" onClick={() => navigate(`/login?redirect=/shared/${type}/${shareId}`)}>
            Sign in with MSPK →
          </Button>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-app text-primary flex items-center justify-center p-4">
        <Card className="border-danger max-w-md w-full p-8 text-center space-y-4">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-lg font-semibold text-pill-danger-text m-0">Access Unavailable</h2>
          <p className="text-sm text-secondary m-0">{error}</p>
          <Button variant="secondary" onClick={() => navigate(isLoggedIn ? '/dashboard' : '/login')}>
            {isLoggedIn ? 'Go to Dashboard' : 'Sign In'}
          </Button>
        </Card>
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
    <div className="min-h-screen bg-app text-primary flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-border-topbar bg-topbar px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="MyStor" className="w-8 h-8 rounded-control object-contain" />
          <div>
            <div className="text-sm font-semibold text-primary leading-tight">MyStor</div>
            <div className="text-[11px] text-muted">
              Developed by{' '}
              <a
                href="https://mspkapps.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-text hover:underline no-underline font-medium"
              >
                MSPK Apps
              </a>{' '}
              • Shared {type === 'folder' ? 'Folder' : 'File'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isLoggedIn ? (
            <Button
              size="sm"
              onClick={() => navigate(data.workspace_id ? `/workspaces/${data.workspace_id}/files` : '/shared')}
            >
              Open in Files →
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/login?redirect=/shared/${type}/${shareId}`)}
              >
                Sign In
              </Button>
              <Button
                size="sm"
                onClick={() => navigate('/register')}
                className="hidden sm:inline-flex"
              >
                Sign up free
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Main Two-Column Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Context Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <Card className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-control bg-accent-soft border border-border-default flex items-center justify-center text-accent-text shrink-0">
                {type === 'folder' ? (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                  </svg>
                ) : (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base font-semibold text-primary break-words m-0">
                  {type === 'folder' ? data.name : data.file_name}
                </h1>
                {type === 'file' && (
                  <p className="text-xs text-secondary mt-0.5 mb-0">
                    {formatBytes(data.file_size)} {data.file_extension ? `• ${data.file_extension.toUpperCase()}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-border-row pt-3.5 space-y-2.5 text-xs">
              {meta?.workspaceName && (
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Workspace</span>
                  <span className="font-medium text-primary">{meta.workspaceName}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-secondary">Access Level</span>
                <StatusPill variant={badge.variant}>{badge.label}</StatusPill>
              </div>
              {expiry && (
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Validity</span>
                  <StatusPill variant={expiry.variant}>⏳ {expiry.label}</StatusPill>
                </div>
              )}
              {maxDl != null && (
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Downloads</span>
                  <span className="font-medium text-primary">{Math.max(0, maxDl - dlCount)} / {maxDl} left</span>
                </div>
              )}
              {activePassword && (
                <div className="flex items-center justify-between">
                  <span className="text-secondary">Protection</span>
                  <span className="inline-flex items-center gap-1.5 text-pill-success-text font-medium">
                    <LockOpenIcon /> Unlocked
                  </span>
                </div>
              )}
            </div>

            {type === 'file' && (
              <Button
                onClick={() => handleDownload()}
                loading={downloading}
                className="w-full"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                {downloading ? 'Preparing download…' : 'Download File'}
              </Button>
            )}
          </Card>
        </aside>

        {/* Content Panel */}
        <section className="lg:col-span-8 space-y-4">
          {actionError && (
            <div className="bg-pill-danger-bg border border-danger text-pill-danger-text text-xs px-4 py-2.5 rounded-control flex items-center justify-between font-medium">
              <span>{actionError}</span>
              <IconButton label="Dismiss error" size="sm" onClick={() => setActionError('')}>
                <CloseIcon />
              </IconButton>
            </div>
          )}

          {/* FILE PREVIEW */}
          {type === 'file' && (
            <Card padding="none" className="overflow-hidden min-h-[380px] flex flex-col">
              <div className="px-4 py-3 border-b border-border-default flex items-center justify-between text-xs text-secondary bg-subtle">
                <span>Preview</span>
                <span className="truncate max-w-[260px] text-primary font-medium">{data.file_name}</span>
              </div>
              <div className="flex-1 flex items-center justify-center p-4 bg-app">
                {fileKind === 'none' ? (
                  <div className="text-center space-y-3 py-12">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-subtle border border-border-default text-secondary flex items-center justify-center">
                      <FileDocIcon size={26} />
                    </div>
                    <div className="text-sm text-primary font-medium">Inline preview is not available for this file type</div>
                    <Button size="sm" onClick={() => handleDownload()} disabled={downloading}>
                      Download to View
                    </Button>
                  </div>
                ) : previewLoading ? (
                  <div className="text-xs text-muted">Loading preview…</div>
                ) : fileKind === 'image' && previewUrl ? (
                  <img src={previewUrl} alt={data.file_name} className="max-h-[70vh] max-w-full rounded-control object-contain" />
                ) : fileKind === 'pdf' && previewUrl ? (
                  <iframe src={previewUrl} title={data.file_name} className="w-full h-[70vh] rounded-control border border-border-default bg-white" />
                ) : fileKind === 'video' && previewUrl ? (
                  <video src={previewUrl} controls className="max-h-[70vh] w-full rounded-control" />
                ) : fileKind === 'audio' && previewUrl ? (
                  <audio src={previewUrl} controls className="w-full max-w-md" />
                ) : fileKind === 'text' && previewText !== null ? (
                  <pre className="w-full max-h-[70vh] overflow-auto text-xs text-primary bg-surface p-4 rounded-control border border-border-default whitespace-pre-wrap m-0">
                    {previewText}
                  </pre>
                ) : (
                  <div className="text-xs text-muted">Preview unavailable. Use Download to open this file.</div>
                )}
              </div>
            </Card>
          )}

          {/* FOLDER CONTENTS */}
          {type === 'folder' && children && (
            <Card padding="none" className="overflow-hidden">
              <div className="px-4 py-3 border-b border-border-default flex flex-wrap items-center justify-between gap-3 bg-subtle">
                <div className="flex items-center gap-1.5 text-xs flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(-1)}
                    className={`font-semibold hover:text-accent-text ui-transition bg-transparent border-none cursor-pointer p-0 ${
                      breadcrumbs.length === 0 ? 'text-primary' : 'text-secondary'
                    }`}
                  >
                    {data.name}
                  </button>
                  {breadcrumbs.map((b, i) => (
                    <React.Fragment key={b.id}>
                      <span className="text-muted">/</span>
                      <button
                        type="button"
                        onClick={() => handleBreadcrumbClick(i)}
                        className={`font-semibold hover:text-accent-text ui-transition bg-transparent border-none cursor-pointer p-0 ${
                          i === breadcrumbs.length - 1 ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {b.name}
                      </button>
                    </React.Fragment>
                  ))}
                </div>

                {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                  <label className="px-3 py-1.5 rounded-control bg-surface hover:bg-surface-hover border border-border-default text-xs font-semibold text-primary cursor-pointer inline-flex items-center gap-1.5 ui-transition">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    {uploadProgress > 0 ? `Uploading ${uploadProgress}%` : 'Upload Files'}
                    <input type="file" multiple className="hidden" onChange={handleUploadFile} disabled={downloading} />
                  </label>
                )}
              </div>

              {selectedFiles.length > 0 && (
                <div className="px-4 py-2.5 bg-accent-soft border-b border-border-default flex items-center justify-between text-xs">
                  <span className="font-semibold text-accent-text">{selectedFiles.length} file(s) selected</span>
                  <Button size="sm" onClick={handleBatchDownload} disabled={downloading}>
                    {selectedFiles.length > 1 ? 'Download as ZIP' : 'Download Selected'}
                  </Button>
                </div>
              )}

              {children.folders.length === 0 && children.files.length === 0 && (
                <div className="p-10 text-center text-sm text-muted">This folder is empty.</div>
              )}

              {children.folders.map(f => (
                <div
                  key={`fd-${f.id}`}
                  onClick={() => handleOpenSubfolder(f)}
                  className="px-4 py-3 border-b border-border-row flex items-center gap-3 hover:bg-row-hover cursor-pointer ui-transition"
                >
                  <div className="w-4" />
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-accent-text shrink-0">
                    <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                  </svg>
                  <span className="flex-1 text-sm font-medium text-primary truncate">{f.name}</span>
                  <span className="text-muted text-xs">Open →</span>
                </div>
              ))}

              {children.files.map(f => (
                <div
                  key={`fl-${f.id}`}
                  onClick={() => toggleSelectFile(f.id)}
                  className="px-4 py-3 border-b border-border-row flex items-center gap-3 hover:bg-row-hover cursor-pointer ui-transition"
                >
                  <div onClick={e => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedFiles.includes(f.id)}
                      onChange={() => toggleSelectFile(f.id)}
                    />
                  </div>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted shrink-0">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-primary truncate">{f.file_name}</div>
                    <div className="text-[11px] text-muted">{formatBytes(f.file_size)}</div>
                  </div>

                  <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                    {getPreviewKind(f) !== 'none' && (
                      <Button variant="secondary" size="sm" onClick={() => handlePreviewFolderFile(f)}>
                        <EyeIcon /> View
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => handleDownload(f.id)} disabled={downloading}>
                      <DownloadIcon /> Download
                    </Button>
                    {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                      <IconButton
                        label="Rename"
                        size="sm"
                        onClick={() => { setRenameTarget({ id: f.id, name: f.file_name }); setRenameValue(f.file_name); }}
                      >
                        <EditIcon />
                      </IconButton>
                    )}
                    {(accessLevel === 'WRITE' || accessLevel === 'FULL' || accessLevel === 'OWNER') && (
                      <IconButton
                        label="Delete"
                        size="sm"
                        className="text-pill-danger-text hover:bg-pill-danger-bg"
                        onClick={() => setDeleteTarget({ id: f.id, name: f.file_name })}
                      >
                        <TrashIcon />
                      </IconButton>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </section>
      </main>

      {/* Folder File Preview Modal */}
      <Modal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.file_name || ''}
        size="xl"
        footer={
          previewFile && (
            <Button size="sm" onClick={() => handleDownload(previewFile.id)}>
              Download
            </Button>
          )
        }
      >
        {previewFile && (
          <div className="overflow-auto flex items-center justify-center bg-app rounded-card border border-border-default p-4 min-h-[300px] max-h-[70vh]">
            {previewFile.loading ? (
              <div className="text-xs text-muted">Loading preview…</div>
            ) : previewFile.kind === 'image' ? (
              <img src={previewFile.url} alt={previewFile.file_name} className="max-h-[64vh] max-w-full object-contain rounded-control" />
            ) : previewFile.kind === 'pdf' ? (
              <iframe src={previewFile.url} title={previewFile.file_name} className="w-full h-[64vh] bg-white rounded-control" />
            ) : previewFile.kind === 'video' ? (
              <video src={previewFile.url} controls className="max-h-[64vh] w-full rounded-control" />
            ) : previewFile.kind === 'audio' ? (
              <audio src={previewFile.url} controls className="w-full max-w-md" />
            ) : (
              <pre className="w-full text-xs text-primary whitespace-pre-wrap m-0">{previewFile.text}</pre>
            )}
          </div>
        )}
      </Modal>

      {/* Rename Modal */}
      <Modal
        isOpen={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename File"
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button type="submit" form="shared-rename-form">Save</Button>
          </>
        }
      >
        <form id="shared-rename-form" onSubmit={confirmRename}>
          <Input
            type="text"
            value={renameValue}
            onChange={e => setRenameValue(e.target.value)}
            autoFocus
          />
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete File"
        message={deleteTarget ? `Are you sure you want to delete "${deleteTarget.name}"?` : ''}
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}

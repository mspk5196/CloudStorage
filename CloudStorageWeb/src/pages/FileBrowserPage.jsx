import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';
import { membersApi, aclApi } from '../api/members.js';
import { devicesApi } from '../api/devices.js';
import FolderPickerModal from '../components/FolderPickerModal.jsx';
import FileViewerModal, { isViewableFile, getMimeTypeFromExt } from '../components/FileViewerModal.jsx';
import ShareAccessModal from '../components/ShareAccessModal.jsx';
import { WINDOWS_STORE_URL, detectClientOs } from '../utils/connectorLinks.js';
import {
  Card,
  Button,
  IconButton,
  Input,
  SearchInput,
  Select,
  Checkbox,
  Avatar,
  StatusPill,
  EmptyState,
  Modal,
  Drawer,
  ConfirmDialog,
  Dropdown,
  Menu,
  SegmentedToggle,
  Skeleton,
  BrandLogo,
  Tooltip,
} from '../components/ui/index.js';

function isImageFileName(name = '') {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext);
}

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

function FileThumbnail({ workspaceId, file, hasOnlineDevice, fallbackClass, fallbackIcon }) {
  const [thumbUrl, setThumbUrl] = useState(null);

  useEffect(() => {
    setThumbUrl(null);
    const fileSize = Number(file?.file_size || 0);
    if (!hasOnlineDevice || !isImageFileName(file?.file_name) || fileSize <= 0 || fileSize >= MAX_THUMBNAIL_BYTES) {
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    let objUrl = null;
    filesApi.getFileBlob(workspaceId, file.id, controller.signal, { thumbnail: true })
      .then((blob) => {
        if (cancelled) return;
        const mime = getMimeTypeFromExt(file.file_extension || `.${(file.file_name || '').split('.').pop()}`);
        objUrl = window.URL.createObjectURL(new Blob([blob], { type: mime }));
        setThumbUrl(objUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      controller.abort();
      if (objUrl) window.URL.revokeObjectURL(objUrl);
    };
  }, [workspaceId, file?.id, file?.file_name, file?.file_extension, file?.file_size, hasOnlineDevice]);

  if (thumbUrl) {
    return (
      <img
        src={thumbUrl}
        alt={file.file_name}
        className="w-full h-32 object-cover rounded-[0.625rem] border border-border-row/80 bg-subtle"
      />
    );
  }

  const ext = (file?.file_name || '').split('.').pop();
  const extLabel = ext && ext !== file?.file_name ? ext.toUpperCase().slice(0, 5) : '';

  return (
    <div className={`w-full h-32 rounded-[0.625rem] border border-border-row/50 flex flex-col items-center justify-center gap-1.5 ${fallbackClass}`}>
      <span className="scale-125">{fallbackIcon}</span>
      {extLabel && (
        <span className="text-[0.6875rem] font-bold tracking-wider uppercase opacity-75">
          {extLabel}
        </span>
      )}
    </div>
  );
}

function truncateMiddle(str = '', maxLen = 38) {
  if (str.length <= maxLen) return str;
  const keep = Math.floor((maxLen - 1) / 2);
  return `${str.slice(0, keep)}…${str.slice(str.length - keep)}`;
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timePart = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${datePart} · ${timePart}`;
}

function getFileTypeChipClass(name = '') {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (['pdf', 'mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) {
    return 'bg-pill-danger-bg text-pill-danger-text';
  }
  if (['csv', 'xls', 'xlsx', 'json', 'yaml', 'yml'].includes(ext)) {
    return 'bg-pill-success-bg text-pill-success-text';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return 'bg-pill-warning-bg text-pill-warning-text';
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'doc', 'docx', 'txt', 'md'].includes(ext)) {
    return 'bg-pill-info-bg text-pill-info-text';
  }
  return 'bg-accent-soft text-accent-text';
}

const MoreIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1.25" />
    <circle cx="19" cy="12" r="1.25" />
    <circle cx="5" cy="12" r="1.25" />
  </svg>
);

// ── Icons ──────────────────────────────────────────────────────────────────
const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
    <path d="M21 3v5h-5"/>
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
    <path d="M8 16H3v5"/>
  </svg>
);
const FolderIcon = ({ open }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={open ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);
const FileIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);
const UploadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14"/><path d="M12 5v14"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);
const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
  </svg>
);
const ShieldIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);
const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

// ── Helpers ────────────────────────────────────────────────────────────────
function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

// ── ACL Drawer ─────────────────────────────────────────────────────────────
function ACLDrawer({ workspaceId, item, itemType, onClose, currentUserEmail }) {
  const [entries, setEntries]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [addEmail, setAddEmail]   = useState('');
  const [addLevel, setAddLevel]   = useState('READ');
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [copied, setCopied]       = useState(false);

  const [linkEnabled, setLinkEnabled] = useState(!!item.link_enabled);
  const [linkLevel, setLinkLevel]     = useState(item.link_access_level || 'READ');
  const [linkShareId, setLinkShareId] = useState(item.link_share_id);
  const [linkSaving, setLinkSaving]   = useState(false);

  const shareUrl = linkShareId
    ? `${window.location.origin}/shared/${itemType === 'folder' ? 'folder' : 'file'}/${linkShareId}`
    : null;

  useEffect(() => {
    setLoading(true);
    const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
    getFn(workspaceId, item.id)
      .then(r => {
        setEntries(r.data?.data || []);
        const linkInfo = r.data?.linkInfo || {};
        if (linkInfo.link_share_id) setLinkShareId(linkInfo.link_share_id);
        if (linkInfo.link_access_level) setLinkLevel(linkInfo.link_access_level);
        setLinkEnabled(!!linkInfo.link_enabled);
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [item.id, workspaceId, itemType]);

  async function handleShare() {
    if (!addEmail || !addEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    setSaving(true); setError(''); setSuccess('');
    try {
      const shareFn = itemType === 'folder' ? aclApi.shareFolder : aclApi.shareFile;
      const r = await shareFn(workspaceId, item.id, addEmail, addLevel);
      if (r.data?.linkShareId && !linkShareId) {
        setLinkShareId(r.data.linkShareId);
        item.link_share_id = r.data.linkShareId;
      }
      const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
      const res = await getFn(workspaceId, item.id);
      setEntries(res.data?.data || []);
      setSuccess(`Shared with ${addEmail}`);
      setAddEmail('');
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to share');
    } finally {
      setSaving(false);
    }
  }

  async function handleRevokeById(aclId) {
    try {
      const revokeFn = itemType === 'folder' ? aclApi.revokeFolder : aclApi.revokeFile;
      await revokeFn(workspaceId, item.id, aclId);
      setEntries(prev => prev.filter(e => e.id !== aclId));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to revoke access');
    }
  }

  async function handleUpdateLevel(entry, newLevel) {
    try {
      const updateFn = itemType === 'folder' ? aclApi.updateFolderEntry : aclApi.updateFileEntry;
      await updateFn(workspaceId, item.id, entry.id, newLevel);
      setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, access_level: newLevel } : e));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update access level');
    }
  }

  async function handleLinkUpdate(enabled, level) {
    setLinkSaving(true);
    setError('');
    try {
      const res = await aclApi.updateLinkAccess(workspaceId, itemType, item.id, enabled, level);
      setLinkEnabled(enabled);
      setLinkLevel(level);
      if (res.data?.linkShareId) {
        setLinkShareId(res.data.linkShareId);
        item.link_share_id = res.data.linkShareId;
      }
      item.link_enabled = enabled;
      item.link_access_level = level;
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Failed to update link sharing');
    } finally {
      setLinkSaving(false);
    }
  }

  const copyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Drawer
      open
      onClose={onClose}
      subtitle={itemType === 'folder' ? 'Folder Sharing' : 'File Sharing'}
      title={itemType === 'folder' ? item.name : item.file_name}
      icon={<ShieldIcon />}
      size="md"
      footer={
        <div className="w-full space-y-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">General Access</div>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
              <ShieldIcon />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <Select
                value={linkEnabled ? 'ANYONE' : 'RESTRICTED'}
                onChange={e => handleLinkUpdate(e.target.value === 'ANYONE', linkLevel)}
                disabled={linkSaving}
                className="text-xs font-semibold"
              >
                <option value="RESTRICTED">Restricted</option>
                <option value="ANYONE">Anyone with the link</option>
              </Select>
              <div className="text-[11px] text-muted">
                {linkEnabled ? 'Anyone on the web with this link can view' : 'Only invited members can access'}
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={copyLink}
            disabled={!shareUrl}
            className={`w-full ${copied ? 'bg-pill-success-bg text-pill-success-text border-success' : ''}`}
          >
            {copied ? 'Link Copied!' : 'Copy Link'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap sm:flex-nowrap min-w-0">
            <Input
              type="email"
              placeholder="Add people by email…"
              value={addEmail}
              onChange={e => { setAddEmail(e.target.value); setError(''); setSuccess(''); }}
              onKeyDown={e => e.key === 'Enter' && handleShare()}
              className="flex-1 min-w-[10rem]"
            />
            <Select
              value={addLevel}
              onChange={e => setAddLevel(e.target.value)}
              className="w-28 shrink-0"
            >
              <option value="READ">Viewer</option>
              <option value="WRITE">Editor</option>
            </Select>
            <Button
              onClick={handleShare}
              loading={saving}
              disabled={!addEmail}
              className="shrink-0"
            >
              {saving ? '…' : 'Share'}
            </Button>
          </div>

          {error && <div className="p-2.5 rounded-control bg-pill-danger-bg border border-danger text-xs text-pill-danger-text font-medium">{error}</div>}
          {success && <div className="p-2.5 rounded-control bg-pill-success-bg border border-success text-xs text-pill-success-text font-medium">{success}</div>}
        </div>

        {/* Granted Users */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">People with access</div>
          {loading ? (
            <div className="text-center py-6 text-xs text-muted">Loading access list…</div>
          ) : entries.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted">Only workspace members have access.</div>
          ) : (
            <div className="space-y-2">
              {entries.map(e => {
                const displayEmail = e.email || e.grantee_email || e.auth_user_id || 'User';
                return (
                  <div key={e.id} className="flex items-center justify-between gap-3 p-2.5 rounded-control bg-subtle border border-border-default min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Avatar name={displayEmail} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-xs text-primary truncate" title={displayEmail}>
                          {displayEmail}
                        </div>
                        <div className="text-[11px] text-muted">
                          {e.access_level === 'READ' ? 'Viewer' : (e.access_level === 'WRITE' ? 'Editor' : e.access_level)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Select
                        value={e.access_level}
                        onChange={ev => handleUpdateLevel(e, ev.target.value)}
                        className="w-auto py-1 text-[11px] font-semibold"
                      >
                        <option value="READ">Viewer</option>
                        <option value="WRITE">Editor</option>
                      </Select>
                      <IconButton
                        label="Remove Access"
                        size="sm"
                        onClick={() => handleRevokeById(e.id)}
                        className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
                      >
                        <TrashIcon />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function FileBrowserPage() {
  const { id: workspaceId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const folderParam = searchParams.get('folder');

  useEffect(() => {
    if (workspaceId) {
      try {
        localStorage.setItem('mystor_selected_workspace_id', String(workspaceId));
      } catch {}
    }
  }, [workspaceId]);

  const [workspace,       setWorkspace]       = useState(null);
  const [folders,         setFolders]         = useState([]);
  const [files,           setFiles]           = useState([]);
  const [members,         setMembers]         = useState([]);
  const [devices,         setDevices]         = useState([]);
  const [devicesLoading,  setDevicesLoading]  = useState(true);
  const [selectedFolder,  setSelectedFolder]  = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [filesLoading,    setFilesLoading]    = useState(false);
  const [error,           setError]           = useState('');
  const [aclItem,         setAclItem]         = useState(null);
  const [aclItems,        setAclItems]        = useState(null);
  const [isOwner,         setIsOwner]         = useState(false);
  const [viewingFile,     setViewingFile]     = useState(null);
  const [viewFileBlob,    setViewFileBlob]    = useState(null);
  const [viewFileBlobUrl, setViewFileBlobUrl] = useState(null);
  const [selectedFiles,   setSelectedFiles]   = useState(new Set());
  const [selectedFolders, setSelectedFolders] = useState(new Set());
  const [viewMode,        setViewMode]        = useState('list'); // 'list' | 'grid'
  const [sortBy,          setSortBy]          = useState('name'); // 'name' | 'size' | 'date'
  const [isDragging,      setIsDragging]      = useState(false);
  const [contextMenu,     setContextMenu]     = useState(null); // { x, y, header, items }
  const [confirmDelete,   setConfirmDelete]   = useState(null); // { type: 'file'|'folder'|'bulk', item?: any }
  const [deletingItem,    setDeletingItem]    = useState(false);
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  // Modal states
  const [showCreate,      setShowCreate]      = useState(false);
  const [newFolderName,   setNewFolderName]   = useState('');
  const [creating,        setCreating]        = useState(false);

  const [renameTarget,    setRenameTarget]    = useState(null);
  const [renameName,      setRenameName]      = useState('');
  const [renameFileTarget,setRenameFileTarget]= useState(null);
  const [renameFileName,  setRenameFileName]  = useState('');

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [downloading, setDownloading] = useState(null);
  const activeTransfersRef = useRef({});

  // Listen for cancel transfer events from TransferWidget
  useEffect(() => {
    const handleCancel = (e) => {
      const taskId = e.detail?.id;
      if (taskId && activeTransfersRef.current[taskId]) {
        try {
          activeTransfersRef.current[taskId].abort();
        } catch (_) {}
        delete activeTransfersRef.current[taskId];
      }
    };
    window.addEventListener('cancel-local-transfer', handleCancel);
    return () => window.removeEventListener('cancel-local-transfer', handleCancel);
  }, []);

  const [searchQuery,   setSearchQuery]   = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const searchTimerRef = useRef(null);

  const [pickerModal, setPickerModal] = useState({
    isOpen: false,
    item: null,
    itemType: 'file',
    action: 'move',
  });

  const openMoveItem = (item, type) => {
    setPickerModal({ isOpen: true, item, itemType: type, action: 'move' });
  };

  const openCopyItem = (item, type) => {
    setPickerModal({ isOpen: true, item, itemType: type, action: 'copy' });
  };

  const handleConfirmPicker = async (targetFolderId) => {
    const { item, itemType, action } = pickerModal;
    if (!item) return;

    if (itemType === 'folder') {
      if (action === 'move') {
        await foldersApi.move(workspaceId, item.id, targetFolderId);
      } else {
        await foldersApi.copy(workspaceId, item.id, targetFolderId);
      }
    } else {
      if (action === 'move') {
        await filesApi.move(workspaceId, item.id, targetFolderId);
      } else {
        await filesApi.copy(workspaceId, item.id, targetFolderId);
      }
    }

    await loadFolders();
    const r = await filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' });
    setFiles(r.data?.data || []);
  };

  const loadFolders = useCallback(async () => {
    setDevicesLoading(true);
    const [wsRes, fRes, mRes, devRes] = await Promise.all([
      workspacesApi.getOne(workspaceId),
      foldersApi.getByWorkspace(workspaceId),
      workspacesApi.getMembers(workspaceId).catch(() => ({ data: { data: [] } })),
      devicesApi.getByWorkspace(workspaceId).catch(() => ({ data: { data: [] } })),
    ]);
    const ws = wsRes.data?.data;
    const loadedFolders = fRes.data?.data || [];
    setWorkspace(ws);
    setIsOwner(!!ws?.is_owner);
    setFolders(loadedFolders);
    setMembers(mRes.data?.data || []);
    setDevices(devRes.data?.data || []);
    setDevicesLoading(false);

    // Sync folder from URL ?folder= param
    if (folderParam) {
      const match = loadedFolders.find(f => String(f.id) === String(folderParam));
      if (match) setSelectedFolder(match);
    } else if (ws?.is_group_only) {
      const rootFolders = loadedFolders.filter(f => !f.parent_folder_id);
      if (rootFolders.length === 1) {
        setSelectedFolder(prev => prev || rootFolders[0]);
      }
    }
  }, [workspaceId, folderParam]);

  const openFolder = useCallback((folder) => {
    setSelectedFolder(folder || null);
    setSelectedFiles(new Set());
    setSelectedFolders(new Set());
    if (folder) {
      setSearchParams({ folder: String(folder.id) });
    } else {
      setSearchParams({});
    }
  }, [setSearchParams]);

  // Keep selectedFolder synced when browser Back/Forward changes ?folder=
  useEffect(() => {
    if (!folders.length) return;
    if (!folderParam) {
      if (!(workspace?.is_group_only && folders.filter(f => !f.parent_folder_id).length === 1)) {
        setSelectedFolder(null);
      }
    } else {
      const match = folders.find(f => String(f.id) === String(folderParam));
      if (match && match.id !== selectedFolder?.id) {
        setSelectedFolder(match);
      }
    }
  }, [folderParam, folders, workspace?.is_group_only, selectedFolder?.id]);

  // Keyboard shortcuts: Alt+Left (back), Alt+Up or Backspace (up one level)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (isEditable) return;

      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        navigate(-1);
      } else if ((e.altKey && e.key === 'ArrowUp') || e.key === 'Backspace') {
        if (selectedFolder) {
          e.preventDefault();
          const parent = selectedFolder.parent_folder_id
            ? folders.find(f => f.id === selectedFolder.parent_folder_id) || null
            : null;
          openFolder(parent);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, selectedFolder, folders, openFolder]);

  const isDeviceOnline = (d) => {
    if (d.status !== 'ONLINE') return false;
    if (d.last_seen && (Date.now() - new Date(d.last_seen).getTime() > 90000)) return false;
    return true;
  };
  const onlineDevicesCount = devices.filter(isDeviceOnline).length;
  const hasOnlineDevice = onlineDevicesCount > 0;

  useEffect(() => {
    setLoading(true);
    loadFolders().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [loadFolders]);

  useEffect(() => {
    if (!workspaceId) return;
    setFilesLoading(true);
    setSelectedFiles(new Set());
    filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' })
      .then(r => setFiles(r.data?.data || []))
      .catch(() => setFiles([]))
      .finally(() => setFilesLoading(false));
  }, [selectedFolder, workspaceId]);

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const q = searchQuery.trim();
    if (!q) { setSearchResults(null); return; }
    searchTimerRef.current = setTimeout(() => {
      filesApi.search(workspaceId, q)
        .then(r => setSearchResults(r.data?.data || []))
        .catch(() => setSearchResults([]));
    }, 300);
    return () => clearTimeout(searchTimerRef.current);
  }, [searchQuery, workspaceId]);

  async function handleCreateFolder() {
    if (!newFolderName.trim()) return;
    setCreating(true);
    try {
      await foldersApi.create(workspaceId, {
        name: newFolderName,
        parentFolderId: selectedFolder?.id || null,
      });
      setNewFolderName(''); setShowCreate(false);
      try {
        await loadFolders();
      } catch (loadErr) {
        console.warn('Folder created, but background reload failed:', loadErr);
      }
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to create folder');
    } finally { setCreating(false); }
  }

  async function handleDeleteFolder(folder) {
    if (!window.confirm(`Delete folder "${folder.name}" and all its contents?`)) return;
    try {
      await foldersApi.delete(workspaceId, folder.id);
      if (selectedFolder?.id === folder.id) setSelectedFolder(null);
      await loadFolders();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to delete folder');
    }
  }

  async function handleRenameFolder() {
    if (!renameName.trim() || !renameTarget) return;
    try {
      await foldersApi.rename(workspaceId, renameTarget.id, renameName);
      setRenameTarget(null); setRenameName('');
      await loadFolders();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to rename folder');
    }
  }

  async function handleUploadFile(e) {
    if (!hasOnlineDevice) {
      alert("Cannot upload files: The storage device for this workspace is offline. Please start the MyStor Connector app on your host machine.");
      e.target.value = null;
      return;
    }

    const selectedFilesList = Array.from(e.target.files);
    if (!selectedFilesList.length || !workspace) {
      e.target.value = null;
      return;
    }

    if (selectedFilesList.length > 50) {
      alert("You can only upload up to 50 files at once.");
      e.target.value = null;
      return;
    }

    try {
      const deviceId = selectedFolder?.device_id || '';
      const localTaskId = `local-${Date.now()}-batch`;
      const totalSize = selectedFilesList.reduce((acc, file) => acc + file.size, 0);
      const batchName = selectedFilesList.length === 1 ? selectedFilesList[0].name : `${selectedFilesList.length} files`;

      const controller = new AbortController();
      activeTransfersRef.current[localTaskId] = controller;

      window.dispatchEvent(new CustomEvent('local-upload', {
        detail: { id: localTaskId, batchId: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'PENDING', type: 'upload' }
      }));

      try {
        const uploadRes = await filesApi.upload(workspaceId, selectedFilesList, selectedFolder?.id, deviceId, (progressEvent) => {
          const loaded = Math.min(totalSize || progressEvent.loaded, progressEvent.loaded || 0);
          const percentCompleted = progressEvent.total > 0 ? Math.min(99, Math.round((progressEvent.loaded * 100) / progressEvent.total)) : 0;
          window.dispatchEvent(new CustomEvent('local-upload', {
            detail: { id: localTaskId, batchId: localTaskId, name: batchName, size: totalSize, transferredBytes: loaded, progress: percentCompleted, status: 'IN_PROGRESS', type: 'upload' }
          }));
        }, controller.signal, localTaskId);

        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, batchId: localTaskId, name: batchName, size: totalSize, transferredBytes: totalSize, progress: 100, status: 'COMPLETED', type: 'upload' }
        }));

        if (uploadRes?.data?.failedCount > 0) {
          alert(uploadRes.data.message);
        }
      } catch (err) {
        if (controller.signal.aborted || err.name === 'CanceledError') {
          window.dispatchEvent(new CustomEvent('local-upload', {
            detail: { id: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'CANCELLED', type: 'upload' }
          }));
          return;
        }
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'FAILED', type: 'upload' }
        }));
        throw err;
      } finally {
        delete activeTransfersRef.current[localTaskId];
      }
      
      const r = await filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' });
      setFiles(r.data?.data || []);
    } catch (err) {
      if (err.name !== 'CanceledError') {
        alert(err.response?.data?.message || 'Failed to upload files');
      }
    } finally {
      e.target.value = null;
    }
  }

  async function handleUploadFolder(e) {
    if (!hasOnlineDevice) {
      alert("Cannot upload folder: The storage device for this workspace is offline. Please start the MyStor Connector app on your host machine.");
      e.target.value = null;
      return;
    }

    const selectedFilesList = Array.from(e.target.files || []);
    if (!selectedFilesList.length || !workspace) {
      e.target.value = null;
      return;
    }

    const firstRel = selectedFilesList[0].webkitRelativePath || selectedFilesList[0].name;
    const rootFolderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Folder';
    const localTaskId = `local-${Date.now()}-folder`;
    const totalSize = selectedFilesList.reduce((acc, f) => acc + (f.size || 0), 0);
    const controller = new AbortController();
    activeTransfersRef.current[localTaskId] = controller;

    window.dispatchEvent(new CustomEvent('local-upload', {
      detail: { id: localTaskId, batchId: localTaskId, isFolder: true, name: `${rootFolderName} (${selectedFilesList.length} files)`, size: totalSize, transferredBytes: 0, progress: 0, status: 'PENDING', type: 'upload' }
    }));

    try {
      const deviceId = selectedFolder?.device_id || '';
      const folderIdMap = { '': selectedFolder?.id || null };

      // Collect and sort unique relative folder paths shallow-to-deep
      const dirSet = new Set();
      for (const f of selectedFilesList) {
        const rel = f.webkitRelativePath || f.name;
        const parts = rel.split('/');
        parts.pop(); // remove filename
        let acc = '';
        for (const seg of parts) {
          if (!seg) continue;
          acc = acc ? `${acc}/${seg}` : seg;
          dirSet.add(acc);
        }
      }

      const sortedDirs = Array.from(dirSet).sort((a, b) => a.split('/').length - b.split('/').length);
      for (const dirPath of sortedDirs) {
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        const parts = dirPath.split('/');
        const name = parts[parts.length - 1];
        const parentPath = parts.slice(0, -1).join('/');
        const parentId = folderIdMap[parentPath] ?? null;
        const existing = (folders || []).find(
          (fl) => fl.name === name && String(fl.parent_folder_id || '') === String(parentId || '')
        );
        if (existing) {
          folderIdMap[dirPath] = existing.id;
        } else {
          const createdRes = await foldersApi.create(workspaceId, { name, parentFolderId: parentId });
          const created = createdRes.data?.data || createdRes.data;
          folderIdMap[dirPath] = created?.id ?? parentId;
        }
      }

      // Group files by target directory and upload in small chunks (5 files) with retry
      const grouped = new Map();
      for (const f of selectedFilesList) {
        const rel = f.webkitRelativePath || f.name;
        const parts = rel.split('/');
        parts.pop();
        const dirPath = parts.join('/');
        if (!grouped.has(dirPath)) grouped.set(dirPath, []);
        grouped.get(dirPath).push(f);
      }

      const uploadChunkWithRetry = async (chunk, targetFolderId, chunkTotal, currentUploaded) => {
        const maxAttempts = 3;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
          try {
            return await filesApi.upload(workspaceId, chunk, targetFolderId, deviceId, (prog) => {
              const clamped = Math.min(chunkTotal, prog.loaded || 0);
              const loaded = currentUploaded + clamped;
              const pct = totalSize > 0 ? Math.min(99, Math.round((loaded * 100) / totalSize)) : 0;
              window.dispatchEvent(new CustomEvent('local-upload', {
                detail: { id: localTaskId, batchId: localTaskId, isFolder: true, name: `${rootFolderName} (${selectedFilesList.length} files)`, size: totalSize, transferredBytes: loaded, progress: pct, status: 'IN_PROGRESS', type: 'upload' }
              }));
            }, controller.signal, localTaskId);
          } catch (chunkErr) {
            if (controller.signal.aborted || chunkErr?.name === 'CanceledError' || chunkErr?.name === 'AbortError') {
              throw chunkErr;
            }
            const status = chunkErr?.response?.status;
            const isTransient = !status || status >= 500 || status === 408 || status === 429;
            if (!isTransient || attempt === maxAttempts) throw chunkErr;
            await new Promise((r) => setTimeout(r, 1500 * attempt));
          }
        }
      };

      let uploadedBytes = 0;
      const folderErrors = [];
      for (const [dirPath, dirFiles] of grouped.entries()) {
        const targetFolderId = folderIdMap[dirPath] ?? selectedFolder?.id ?? null;
        for (let i = 0; i < dirFiles.length; i += 5) {
          if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
          const chunk = dirFiles.slice(i, i + 5);
          const chunkTotal = chunk.reduce((s, f) => s + (f.size || 0), 0);
          const uploadRes = await uploadChunkWithRetry(chunk, targetFolderId, chunkTotal, uploadedBytes);
          if (uploadRes?.data?.failedCount > 0 && uploadRes.data?.message) {
            folderErrors.push(uploadRes.data.message);
          }
          uploadedBytes += chunkTotal;
        }
      }

      window.dispatchEvent(new CustomEvent('local-upload', {
        detail: { id: localTaskId, batchId: localTaskId, isFolder: true, name: `${rootFolderName} (${selectedFilesList.length} files)`, size: totalSize, transferredBytes: totalSize, progress: 100, status: 'COMPLETED', type: 'upload' }
      }));

      if (folderErrors.length > 0) {
        alert(folderErrors[0]);
      }

      await loadFolders();
      const r = await filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' });
      setFiles(r.data?.data || []);
    } catch (err) {
      if (controller.signal.aborted || err.name === 'CanceledError' || err.name === 'AbortError') {
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: `${rootFolderName} (${selectedFilesList.length} files)`, size: totalSize, progress: 0, status: 'CANCELLED', type: 'upload' }
        }));
      } else {
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: `${rootFolderName} (${selectedFilesList.length} files)`, size: totalSize, progress: 0, status: 'FAILED', type: 'upload' }
        }));
        alert(err.response?.data?.message || err.message || 'Failed to upload folder');
      }
    } finally {
      delete activeTransfersRef.current[localTaskId];
      e.target.value = null;
    }
  }

  async function handleRenameFile() {
    if (!renameFileName.trim() || !renameFileTarget) return;
    try {
      await filesApi.rename(workspaceId, renameFileTarget.id, renameFileName);
      setFiles(prev => prev.map(f => f.id === renameFileTarget.id ? { ...f, file_name: renameFileName } : f));
      setRenameFileTarget(null); setRenameFileName('');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to rename file');
    }
  }

  async function handleDownloadFile(file) {
    if (!hasOnlineDevice) {
      const proceed = window.confirm("Notice: The host storage connector is offline. The download may fail if the file is not currently cached. Do you want to try anyway?");
      if (!proceed) return;
    }
    const downloadTaskId = `download-${file.id}-${Date.now()}`;
    const controller = new AbortController();
    activeTransfersRef.current[downloadTaskId] = controller;
    setDownloading(file.id);

    window.dispatchEvent(new CustomEvent('local-upload', {
      detail: { id: downloadTaskId, name: file.file_name, size: file.file_size || 0, progress: 0, status: 'IN_PROGRESS', type: 'download' }
    }));

    try {
      await filesApi.download(workspaceId, file.id, file.file_name, file.file_extension, (progressEvent) => {
        const pct = progressEvent.total ? Math.round((progressEvent.loaded * 100) / progressEvent.total) : 50;
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: downloadTaskId, name: file.file_name, size: file.file_size || 0, progress: pct, status: 'IN_PROGRESS', type: 'download' }
        }));
      }, controller.signal);

      window.dispatchEvent(new CustomEvent('local-upload', {
        detail: { id: downloadTaskId, name: file.file_name, size: file.file_size || 0, progress: 100, status: 'COMPLETED', type: 'download' }
      }));
    } catch (e) {
      if (controller.signal.aborted || e.name === 'CanceledError') {
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: downloadTaskId, name: file.file_name, size: file.file_size || 0, progress: 0, status: 'CANCELLED', type: 'download' }
        }));
        return;
      }
      window.dispatchEvent(new CustomEvent('local-upload', {
        detail: { id: downloadTaskId, name: file.file_name, size: file.file_size || 0, progress: 0, status: 'FAILED', type: 'download' }
      }));
      alert(e.response?.data?.message || 'Download failed');
    } finally {
      delete activeTransfersRef.current[downloadTaskId];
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

    if (!isViewableFile(file)) {
      alert("Preview is not available for this file type. Please download it to view on your device.");
      return;
    }

    if (!hasOnlineDevice) {
      alert("Cannot preview file: The host storage connector is offline. Please start the MyStor Connector app to view files.");
      return;
    }

    setDownloading(file.id);
    try {
      const rawBlob = await filesApi.getFileBlob(workspaceId, file.id);
      const mime = getMimeTypeFromExt(ext);
      const typedBlob = new Blob([rawBlob], { type: mime });
      const url = window.URL.createObjectURL(typedBlob);

      setViewFileBlob(typedBlob);
      setViewFileBlobUrl(url);
      setViewingFile(file);
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to open file for viewing');
    } finally {
      setDownloading(null);
    }
  }

  function handleCloseViewer() {
    if (viewFileBlobUrl) {
      window.URL.revokeObjectURL(viewFileBlobUrl);
    }
    setViewingFile(null);
    setViewFileBlob(null);
    setViewFileBlobUrl(null);
  }

  function handleDeleteFile(file) {
    setConfirmDelete({ type: 'file', item: file });
  }

  function handleDeleteFolderConfirm(folder) {
    setConfirmDelete({ type: 'folder', item: folder });
  }

  const toggleFileSelection = (id) => {
    setSelectedFiles(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const caps = workspace?.capabilities || {};
  const canShareItem = (item) => isOwner || (workspace?.is_group_only ? item?.accessLevel === 'FULL' : !!caps.FILES_SHARE_EXTERNAL);
  const canDeleteItem = (item) => isOwner || (workspace?.is_group_only ? (item?.accessLevel === 'FULL' || item?.accessLevel === 'WRITE') : !!caps.FILES_DELETE);
  const canEditItem = (item) => isOwner || item?.accessLevel === 'FULL' || item?.accessLevel === 'WRITE';
  const canSelectItem = (item) => canShareItem(item) || canDeleteItem(item);

  const toggleAllSelection = () => {
    const selectable = files.filter(f => canSelectItem(f));
    if (selectedFiles.size === selectable.length) {
      setSelectedFiles(new Set());
      setSelectedFolders(new Set());
    } else {
      setSelectedFiles(new Set(selectable.map(f => f.id)));
      setSelectedFolders(new Set(currentSubfolders.filter(f => canSelectItem(f)).map(f => f.id)));
    }
  };

  const toggleFolderSelection = (id) => {
    setSelectedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = () => {
    const totalCount = selectedFiles.size + selectedFolders.size;
    if (!totalCount) return;
    setConfirmDelete({ type: 'bulk', count: totalCount });
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDelete) return;
    setDeletingItem(true);
    try {
      if (confirmDelete.type === 'file') {
        const file = confirmDelete.item;
        await filesApi.delete(workspaceId, file.id);
        setFiles(p => p.filter(f => f.id !== file.id));
        setSelectedFiles(p => {
          const next = new Set(p);
          next.delete(file.id);
          return next;
        });
      } else if (confirmDelete.type === 'folder') {
        const folder = confirmDelete.item;
        await foldersApi.delete(workspaceId, folder.id);
        setFolders(p => p.filter(f => f.id !== folder.id));
        if (selectedFolder?.id === folder.id) setSelectedFolder(null);
        setSelectedFolders(p => {
          const next = new Set(p);
          next.delete(folder.id);
          return next;
        });
      } else if (confirmDelete.type === 'bulk') {
        for (const id of selectedFiles) {
          await filesApi.delete(workspaceId, id);
        }
        for (const id of selectedFolders) {
          await foldersApi.delete(workspaceId, id);
        }
        setFiles(p => p.filter(f => !selectedFiles.has(f.id)));
        setFolders(p => p.filter(f => !selectedFolders.has(f.id)));
        setSelectedFiles(new Set());
        setSelectedFolders(new Set());
      }
      setConfirmDelete(null);
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to delete item(s)');
    } finally {
      setDeletingItem(false);
    }
  };

  const handleBulkDownload = async () => {
    for (const id of selectedFiles) {
      const f = files.find(item => item.id === id);
      if (f) await handleDownloadFile(f);
    }
  };

  // Build folder path from root
  const folderPath = [];
  let curr = selectedFolder;
  while (curr) {
    folderPath.unshift(curr);
    curr = folders.find(f => f.id === curr.parent_folder_id);
  }

  const currentSubfolders = folders
    .filter(f => f.parent_folder_id === (selectedFolder?.id || null))
    .sort((a, b) => a.name.localeCompare(b.name));

  const sortedFiles = [...files].sort((a, b) => {
    if (sortBy === 'size') return (b.file_size || 0) - (a.file_size || 0);
    if (sortBy === 'date') {
      return new Date(b.last_modified_at || b.created_at || 0) - new Date(a.last_modified_at || a.created_at || 0);
    }
    return (a.file_name || '').localeCompare(b.file_name || '');
  });

  const totalItemsCount = currentSubfolders.length + sortedFiles.length;
  const totalBytesSize = sortedFiles.reduce((acc, f) => acc + (Number(f.file_size) || 0), 0);
  const totalSelectedCount = selectedFiles.size + selectedFolders.size;

  const selectableFilesCount = sortedFiles.filter(f => canSelectItem(f)).length;
  const selectableFoldersCount = currentSubfolders.filter(f => canSelectItem(f)).length;
  const totalSelectableCount = selectableFilesCount + selectableFoldersCount;
  const allSelected = totalSelectableCount > 0 && totalSelectedCount === totalSelectableCount;
  const someSelected = totalSelectedCount > 0 && !allSelected;

  const parentFolder = selectedFolder
    ? (selectedFolder.parent_folder_id
        ? folders.find(f => f.id === selectedFolder.parent_folder_id) || null
        : null)
    : null;
  const canGoUp = Boolean(
    selectedFolder &&
    !(workspace?.is_group_only && folders.filter(f => !f.parent_folder_id).length === 1 && !selectedFolder.parent_folder_id)
  );

  const topbarBreadcrumbs = [
    { label: 'Workspaces', path: '/dashboard' },
    { label: workspace?.name || 'Workspace', path: `/workspaces/${workspaceId}` },
    {
      label: 'Files',
      onClick: selectedFolder ? () => openFolder(null) : undefined,
    },
    ...folderPath.map((f, idx) => ({
      label: f.name,
      onClick: idx < folderPath.length - 1 ? () => openFolder(f) : undefined,
    })),
  ];

  return (
    <AppLayout
      active="/workspaces"
      title="File Browser"
      subtitle={`${selectedFolder ? selectedFolder.name : (workspace?.name || 'Workspace')} · ${totalItemsCount} items · ${formatBytes(totalBytesSize)}`}
      breadcrumbs={topbarBreadcrumbs}
      actions={
        (!workspace?.is_group_only || !!selectedFolder) ? (() => {
          const caps = workspace?.capabilities || {};
          const folderWritable = selectedFolder?.accessLevel === 'WRITE' || selectedFolder?.accessLevel === 'FULL';
          const canUploadHere = isOwner || !!caps.FILES_UPLOAD || folderWritable;
          const canCreateFolderHere = isOwner || !!caps.FOLDERS_CREATE || folderWritable;
          if (!canUploadHere && !canCreateFolderHere) return null;
          return (
            <>
              <input
                type="file"
                multiple
                ref={fileInputRef}
                className="hidden"
                onChange={handleUploadFile}
              />
              <input
                type="file"
                webkitdirectory=""
                directory=""
                multiple
                ref={folderInputRef}
                className="hidden"
                onChange={handleUploadFolder}
              />
              {canUploadHere && (
                <Button
                  id="upload-file-btn"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    if (!hasOnlineDevice) {
                      alert('Cannot upload files: The storage device for this workspace is offline. Please start the MyStor Connector app on your host machine.');
                      return;
                    }
                    fileInputRef.current?.click();
                  }}
                >
                  <UploadIcon /> Upload
                </Button>
              )}
              {canUploadHere && canCreateFolderHere && (
                <Button
                  id="upload-folder-btn"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    if (!hasOnlineDevice) {
                      alert('Cannot upload folder: The storage device for this workspace is offline. Please start the MyStor Connector app on your host machine.');
                      return;
                    }
                    folderInputRef.current?.click();
                  }}
                >
                  <FolderIcon /> Upload Folder
                </Button>
              )}
              {canCreateFolderHere && (
                <Button
                  id="create-folder-btn"
                  size="md"
                  onClick={() => setShowCreate(true)}
                >
                  <PlusIcon /> New Folder
                </Button>
              )}
            </>
          );
        })() : null
      }
    >
      {/* Viewer Modal */}
      {viewingFile && (
        <FileViewerModal
          file={viewingFile}
          blob={viewFileBlob}
          blobUrl={viewFileBlobUrl}
          onClose={handleCloseViewer}
          onDownload={handleDownloadFile}
        />
      )}

      {/* Share / Manage Access Modal */}
      {(aclItem || (aclItems && aclItems.length > 0)) && (
        <ShareAccessModal
          open
          workspaceId={workspaceId}
          item={aclItem?.data}
          itemType={aclItem?.type}
          items={aclItems}
          members={members}
          onClose={() => {
            setAclItem(null);
            setAclItems(null);
          }}
          currentUserEmail={user?.email}
        />
      )}

      <div className="space-y-5">

        {error && (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {error}
          </div>
        )}

        {/* Storage Device Offline Slim Banner */}
        {!devicesLoading && !hasOnlineDevice && !offlineBannerDismissed && (
          <div className="px-4 py-2.5 rounded-control bg-pill-warning-bg border border-warning/40 flex items-center justify-between gap-3 flex-wrap text-[0.875rem]">
            <div className="flex items-center gap-2.5 min-w-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-pill-warning-text shrink-0">
                <line x1="1" y1="1" x2="23" y2="23" />
                <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
                <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
                <path d="M10.71 5.05A16 16 0 0 1 22.56 9" />
                <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
              <span className="font-medium text-primary truncate">
                Storage Device Offline —{' '}
                <span className="text-secondary font-normal">
                  {devices.length === 0
                    ? 'No host storage device connected. Uploads and downloads are disabled.'
                    : 'Host connector disconnected. Live transfers are paused.'}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  devicesApi.getByWorkspace(workspaceId)
                    .then(res => setDevices(res.data?.data || []))
                    .catch(() => {});
                }}
              >
                <RefreshIcon /> Refresh
              </Button>
              {detectClientOs() === 'windows' ? (
                <a
                  href={WINDOWS_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline"
                >
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                  >
                    Download Connector
                  </Button>
                </a>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/releases')}
                >
                  Download Connector
                </Button>
              )}
              <IconButton
                label="Dismiss notice"
                size="sm"
                onClick={() => setOfflineBannerDismissed(true)}
              >
                <CloseIcon />
              </IconButton>
            </div>
          </div>
        )}

        {/* Main File Card (contains Quick Access, Toolbar/Selection Bar, Table/Grid, Footer) */}
        <Card
          padding="none"
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer?.files?.length) {
              handleUploadFile({ target: { files: e.dataTransfer.files, value: '' } });
            }
          }}
          className={`rounded-2xl overflow-hidden flex flex-col min-h-[calc(100vh-14.5rem)] relative ui-transition ${
            isDragging ? 'ring-2 ring-accent border-accent bg-accent-soft/20' : ''
          }`}
        >
          {/* Drag & Drop Overlay */}
          {isDragging && (
            <div className="absolute inset-0 z-30 bg-surface/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3 pointer-events-none">
              <div className="w-14 h-14 rounded-2xl bg-accent-soft text-accent-text flex items-center justify-center">
                <UploadIcon />
              </div>
              <div className="text-base font-semibold text-primary">Drop files to upload</div>
              <div className="text-sm text-muted">
                Uploading to {selectedFolder ? selectedFolder.name : workspace?.name}
              </div>
            </div>
          )}

          {/* Path Bar Row (Back, Up, Full Breadcrumb with middle ellipsis) */}
          <div className="px-5 py-2.5 border-b border-border-row bg-subtle/60 flex items-center gap-2 min-w-0 overflow-hidden">
            <div className="flex items-center gap-1 shrink-0">
              <Tooltip content="Back (Alt+Left)">
                <IconButton
                  label="Back"
                  size="sm"
                  onClick={() => navigate(-1)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </IconButton>
              </Tooltip>
              <Tooltip content={canGoUp ? `Back to ${parentFolder ? parentFolder.name : (workspace?.name || 'root')}` : 'At workspace root'}>
                <IconButton
                  label="Up one level"
                  size="sm"
                  disabled={!canGoUp}
                  onClick={() => canGoUp && openFolder(parentFolder)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                </IconButton>
              </Tooltip>
            </div>

            <div className="h-4 w-px bg-border-default shrink-0" />

            <nav aria-label="Folder path" className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden text-[0.875rem]">
              {!(workspace?.is_group_only && folders.filter(f => !f.parent_folder_id).length === 1) && (
                <button
                  type="button"
                  onClick={() => openFolder(null)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-transparent border-none cursor-pointer ui-transition shrink-0 ${
                    !selectedFolder
                      ? 'font-semibold text-primary cursor-default'
                      : 'text-secondary hover:text-primary hover:bg-surface-hover'
                  }`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span className="max-w-[10rem] truncate">{workspace?.name || 'Workspace'}</span>
                </button>
              )}

              {(() => {
                if (folderPath.length === 0) return null;
                const collapseMiddle = folderPath.length > 3;
                const middleItems = collapseMiddle ? folderPath.slice(0, folderPath.length - 2) : [];
                const visibleItems = collapseMiddle ? folderPath.slice(folderPath.length - 2) : folderPath;

                return (
                  <>
                    {collapseMiddle && (
                      <>
                        <span className="text-muted shrink-0">›</span>
                        <Menu
                          align="left"
                          width={210}
                          trigger={
                            <button
                              type="button"
                              aria-label="Show parent folders"
                              className="px-2 py-1 rounded-md text-secondary hover:text-primary hover:bg-surface-hover bg-transparent border-none cursor-pointer ui-transition"
                            >
                              …
                            </button>
                          }
                          items={middleItems.map(mf => ({
                            label: mf.name,
                            icon: <FolderIcon />,
                            onClick: () => openFolder(mf),
                          }))}
                        />
                      </>
                    )}
                    {visibleItems.map((f, idx) => {
                      const isLast = idx === visibleItems.length - 1;
                      return (
                        <React.Fragment key={f.id}>
                          <span className="text-muted shrink-0">›</span>
                          {isLast ? (
                            <span className="px-2 py-1 font-semibold text-primary truncate" title={f.name}>
                              {f.name}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openFolder(f)}
                              className="px-2 py-1 rounded-md text-secondary hover:text-primary hover:bg-surface-hover bg-transparent border-none cursor-pointer truncate max-w-[12rem] ui-transition"
                              title={f.name}
                            >
                              {f.name}
                            </button>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </>
                );
              })()}
            </nav>
          </div>

          {/* Quick Access Row (inside Card, 40px chips) */}
          {!loading && searchResults === null && currentSubfolders.length > 0 && (
            <div className="px-5 py-3 border-b border-border-row bg-subtle/40 flex items-center gap-3 overflow-x-auto">
              <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted shrink-0">
                Quick Access
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {currentSubfolders.slice(0, 8).map(f => (
                  <button
                    key={`qa-${f.id}`}
                    type="button"
                    onClick={() => openFolder(f)}
                    className="h-10 px-3.5 rounded-[0.625rem] bg-surface hover:bg-surface-hover border border-border-default hover:border-accent/40 inline-flex items-center gap-2 text-[0.875rem] font-medium text-primary whitespace-nowrap ui-transition cursor-pointer shrink-0"
                  >
                    <span className="text-accent-text inline-flex shrink-0"><FolderIcon /></span>
                    <span className="max-w-[11rem] truncate">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Toolbar OR Selection Bar (in-place replacement) */}
          {totalSelectedCount > 0 ? (
            <div className="px-5 py-3 border-b border-border-default bg-accent-soft/50 flex items-center justify-between gap-3 flex-wrap ui-tab-fade">
              <div className="flex items-center gap-3">
                <span className="text-[0.9375rem] font-semibold text-accent-text tabular-nums">
                  {totalSelectedCount} selected
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {(isOwner || !!caps.FILES_SHARE_EXTERNAL) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const chosen = [
                        ...Array.from(selectedFolders)
                          .map(id => folders.find(item => item.id === id))
                          .filter(Boolean)
                          .map(data => ({ data, type: 'folder' })),
                        ...Array.from(selectedFiles)
                          .map(id => files.find(item => item.id === id))
                          .filter(Boolean)
                          .map(data => ({ data, type: 'file' })),
                      ];
                      if (chosen.length === 1) {
                        setAclItem(chosen[0]);
                      } else if (chosen.length > 1) {
                        setAclItems(chosen);
                      }
                    }}
                  >
                    <ShieldIcon /> Share
                  </Button>
                )}
                {selectedFiles.size > 0 && (
                  <Button size="sm" variant="secondary" onClick={handleBulkDownload}>
                    <DownloadIcon /> Download
                  </Button>
                )}
                {selectedFiles.size === 1 && selectedFolders.size === 0 && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const f = files.find(item => selectedFiles.has(item.id));
                        if (f) openMoveItem(f, 'file');
                      }}
                    >
                      Move
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const f = files.find(item => selectedFiles.has(item.id));
                        if (f) openCopyItem(f, 'file');
                      }}
                    >
                      Copy
                    </Button>
                  </>
                )}
                {(isOwner || (workspace?.is_group_only ? true : !!caps.FILES_DELETE)) && (
                  <Button size="sm" variant="danger" onClick={handleBulkDelete}>
                    <TrashIcon /> Delete
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedFiles(new Set());
                    setSelectedFolders(new Set());
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>
          ) : (
            <div className="px-5 py-3 border-b border-border-default bg-surface flex items-center gap-3 w-full min-w-0 max-[720px]:flex-wrap">
              <SearchInput
                placeholder="Search files…"
                shortcut="⌘K"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full min-[720px]:flex-1 min-w-0 min-[720px]:max-w-[420px]"
              />

              <div className="hidden min-[720px]:block flex-1" />

              <div className="flex items-center gap-2.5 shrink-0 ml-auto min-[720px]:ml-0">
                <Select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  aria-label="Sort files"
                  className="!w-auto max-w-[150px] h-10 text-[0.875rem] shrink-0"
                >
                  <option value="name">Sort: Name</option>
                  <option value="size">Sort: Size</option>
                  <option value="date">Sort: Modified</option>
                </Select>

                <SegmentedToggle
                  value={viewMode}
                  onChange={setViewMode}
                  className="shrink-0"
                  options={[
                    {
                      value: 'list',
                      ariaLabel: 'List view',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="8" x2="21" y1="6" y2="6" />
                          <line x1="8" x2="21" y1="12" y2="12" />
                          <line x1="8" x2="21" y1="18" y2="18" />
                          <line x1="3" x2="3.01" y1="6" y2="6" />
                          <line x1="3" x2="3.01" y1="12" y2="12" />
                          <line x1="3" x2="3.01" y1="18" y2="18" />
                        </svg>
                      ),
                    },
                    {
                      value: 'grid',
                      ariaLabel: 'Grid view',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="7" height="7" x="3" y="3" rx="1" />
                          <rect width="7" height="7" x="14" y="3" rx="1" />
                          <rect width="7" height="7" x="14" y="14" rx="1" />
                          <rect width="7" height="7" x="3" y="14" rx="1" />
                        </svg>
                      ),
                    },
                  ]}
                />

                <div className="hidden min-[1100px]:block h-5 w-px bg-border-default shrink-0" />

                {/* Desktop (>= 1100px): inline icon buttons with Tooltips */}
                <div className="hidden min-[1100px]:flex items-center gap-1 shrink-0">
                  <Tooltip content="Transfers">
                    <IconButton
                      id="transfers-btn"
                      label="Transfers"
                      variant="ghost"
                      onClick={() => navigate(`/workspaces/${workspaceId}/progress`)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m7 16-4-4 4-4" />
                        <path d="M3 12h18" />
                        <path d="m17 8 4 4-4 4" />
                      </svg>
                    </IconButton>
                  </Tooltip>

                  <Tooltip content="Trash">
                    <IconButton
                      id="trash-btn"
                      label="Trash"
                      variant="ghost"
                      onClick={() => navigate(`/workspaces/${workspaceId}/trash`)}
                    >
                      <TrashIcon />
                    </IconButton>
                  </Tooltip>

                  <Tooltip content="Workspace Permissions & Manage">
                    <IconButton
                      id="manage-workspace-btn"
                      label="Manage Workspace"
                      variant="ghost"
                      onClick={() => navigate(`/workspaces/${workspaceId}`)}
                    >
                      <ShieldIcon />
                    </IconButton>
                  </Tooltip>
                </div>

                {/* Below 1100px: collapse icon buttons into More menu */}
                <div className="min-[1100px]:hidden shrink-0">
                  <Menu
                    trigger={
                      <IconButton label="More workspace tools" variant="ghost">
                        <MoreIcon />
                      </IconButton>
                    }
                    items={[
                      {
                        label: 'Transfers',
                        icon: (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m7 16-4-4 4-4" />
                            <path d="M3 12h18" />
                            <path d="m17 8 4 4-4 4" />
                          </svg>
                        ),
                        onClick: () => navigate(`/workspaces/${workspaceId}/progress`),
                      },
                      {
                        label: 'Trash',
                        icon: <TrashIcon />,
                        onClick: () => navigate(`/workspaces/${workspaceId}/trash`),
                      },
                      {
                        label: 'Permissions & Manage',
                        icon: <ShieldIcon />,
                        onClick: () => navigate(`/workspaces/${workspaceId}`),
                      },
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {selectedFolder && (
            <div className="flex items-center justify-between px-5 py-3 border-b border-border-row bg-subtle">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[0.625rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                  <FolderIcon open />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[0.9375rem] text-primary truncate">{selectedFolder.name}</div>
                  <div className="text-[0.8125rem] text-muted tabular-nums">{sortedFiles.length} files</div>
                </div>
              </div>
              {canShareItem(selectedFolder) && (
                <Button
                  id={`acl-btn-${selectedFolder.id}`}
                  variant="secondary"
                  size="sm"
                  onClick={() => setAclItem({ data: selectedFolder, type: 'folder' })}
                >
                  <ShieldIcon /> Manage Access
                </Button>
              )}
            </div>
          )}

          {/* Body: Loading Skeleton / Search / Empty / List or Grid */}
          <div className="flex-1 flex flex-col">
            {loading ? (
              <div className="p-5 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : searchResults !== null ? (
              <div>
                <div className="px-5 py-3 text-[0.875rem] text-secondary border-b border-border-default bg-subtle flex items-center justify-between">
                  <span>{searchResults.length} search result(s) for &quot;{searchQuery.trim()}&quot;</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setSearchQuery(''); setSearchResults(null); }}
                  >
                    Clear Search
                  </Button>
                </div>
                {searchResults.length === 0 ? (
                  <EmptyState
                    icon={<FileIcon />}
                    title="No matching files"
                    description="Try a different file name or clear your search filter."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <tbody className="divide-y divide-border-row">
                        {searchResults.map(f => (
                          <tr key={f.id} className="h-14 hover:bg-row-hover ui-transition">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0 ${getFileTypeChipClass(f.file_name)}`}>
                                  <FileIcon />
                                </div>
                                <span className="text-[0.9375rem] font-semibold text-primary" title={f.file_name}>
                                  {truncateMiddle(f.file_name)}
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3 text-[0.875rem] text-secondary">{f.relative_path}</td>
                            <td className="px-5 py-3 text-[0.875rem] text-secondary tabular-nums">{formatBytes(f.file_size)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : totalItemsCount === 0 ? (
              <EmptyState
                icon={<BrandLogo size="lg" iconOnly />}
                title="This folder is empty"
                description="Drag and drop files here, or use Upload to add files to this folder."
                action={
                  ((!workspace?.is_group_only || !!selectedFolder) && (isOwner || !!caps.FILES_UPLOAD || selectedFolder?.accessLevel === 'WRITE' || selectedFolder?.accessLevel === 'FULL')) ? (
                    <Button
                      size="md"
                      onClick={() => {
                        if (!hasOnlineDevice) {
                          alert('Cannot upload files: The storage device for this workspace is offline.');
                          return;
                        }
                        fileInputRef.current?.click();
                      }}
                    >
                      <UploadIcon /> Upload Files
                    </Button>
                  ) : null
                }
              />
            ) : viewMode === 'grid' ? (
              <div className="p-5 grid grid-cols-[repeat(auto-fill,minmax(215px,1fr))] gap-4">
                {currentSubfolders.map(f => {
                  const folderHeader = {
                    icon: <FolderIcon />,
                    iconClassName: 'bg-accent-soft text-accent-text',
                    title: f.name,
                    subtitle: 'Folder',
                  };
                  const folderMenuItems = [
                    canShareItem(f) && {
                      label: 'Permissions & Share',
                      icon: <ShieldIcon />,
                      onClick: () => setAclItem({ data: f, type: 'folder' }),
                    },
                    canEditItem(f) && {
                      label: 'Move Folder',
                      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>,
                      onClick: () => openMoveItem(f, 'folder'),
                    },
                    (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                      label: 'Copy Folder',
                      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
                      onClick: () => openCopyItem(f, 'folder'),
                    },
                    canEditItem(f) && {
                      label: 'Rename',
                      icon: <EditIcon />,
                      onClick: () => { setRenameTarget(f); setRenameName(f.name); },
                    },
                    canDeleteItem(f) && { divider: true },
                    canDeleteItem(f) && {
                      label: 'Delete Folder',
                      icon: <TrashIcon />,
                      danger: true,
                      onClick: () => handleDeleteFolderConfirm(f),
                    },
                  ].filter(Boolean);

                  const isFolderSelected = selectedFolders.has(f.id);
                  return (
                    <Card
                      key={`g-folder-${f.id}`}
                      hover
                      padding="p-3.5"
                      onClick={() => openFolder(f)}
                      onContextMenu={(e) => {
                        if (!folderMenuItems.length) return;
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, header: folderHeader, items: folderMenuItems });
                      }}
                      className={`group rounded-[0.875rem] flex items-center justify-between gap-3 ${
                        isFolderSelected ? 'ring-2 ring-accent bg-accent-soft/30' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-[0.625rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                          <FolderIcon />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[0.9375rem] font-semibold text-primary truncate" title={f.name}>
                            {f.name}
                          </div>
                          <div className="text-[0.75rem] text-muted mt-0.5">Folder</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        {canSelectItem(f) && (
                          <div className={`ui-transition ${isFolderSelected || totalSelectedCount > 0 ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'}`}>
                            <Checkbox
                              checked={isFolderSelected}
                              onChange={() => toggleFolderSelection(f.id)}
                            />
                          </div>
                        )}
                        {folderMenuItems.length > 0 && (
                          <Menu
                            header={folderHeader}
                            trigger={
                              <IconButton label="More folder actions" size="sm">
                                <MoreIcon />
                              </IconButton>
                            }
                            items={folderMenuItems}
                          />
                        )}
                      </div>
                    </Card>
                  );
                })}
                {sortedFiles.map(f => {
                  const fileChipClass = getFileTypeChipClass(f.file_name);
                  const fileHeader = {
                    icon: <FileIcon />,
                    iconClassName: fileChipClass,
                    title: f.file_name,
                    subtitle: formatBytes(f.file_size),
                  };
                  const fileMenuItems = [
                    isViewableFile(f) && {
                      label: 'Preview',
                      icon: <EyeIcon />,
                      disabled: downloading === f.id,
                      onClick: () => handleViewFile(f),
                    },
                    {
                      label: 'Download',
                      icon: <DownloadIcon />,
                      onClick: () => handleDownloadFile(f),
                    },
                    canShareItem(f) && {
                      label: 'Permissions & Share',
                      icon: <ShieldIcon />,
                      onClick: () => setAclItem({ data: f, type: 'file' }),
                    },
                    canEditItem(f) && {
                      label: 'Move',
                      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>,
                      onClick: () => openMoveItem(f, 'file'),
                    },
                    (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                      label: 'Copy',
                      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
                      onClick: () => openCopyItem(f, 'file'),
                    },
                    canEditItem(f) && {
                      label: 'Rename',
                      icon: <EditIcon />,
                      onClick: () => { setRenameFileTarget(f); setRenameFileName(f.file_name); },
                    },
                    canDeleteItem(f) && { divider: true },
                    canDeleteItem(f) && {
                      label: 'Delete',
                      icon: <TrashIcon />,
                      danger: true,
                      onClick: () => handleDeleteFile(f),
                    },
                  ].filter(Boolean);

                  const isFileSelected = selectedFiles.has(f.id);
                  const canPreview = isViewableFile(f);
                  return (
                    <Card
                      key={`g-file-${f.id}`}
                      hover
                      padding="p-3"
                      onContextMenu={(e) => {
                        if (!fileMenuItems.length) return;
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, header: fileHeader, items: fileMenuItems });
                      }}
                      className={`group rounded-[0.875rem] flex flex-col justify-between gap-2.5 ${
                        isFileSelected ? 'ring-2 ring-accent bg-accent-soft/30' : ''
                      }`}
                    >
                      <div
                        className={`relative ${canPreview ? 'cursor-pointer' : ''}`}
                        onClick={() => {
                          if (canPreview) handleViewFile(f);
                        }}
                      >
                        <FileThumbnail
                          workspaceId={workspaceId}
                          file={f}
                          hasOnlineDevice={hasOnlineDevice}
                          fallbackClass={fileChipClass}
                          fallbackIcon={<FileIcon />}
                        />
                        {canSelectItem(f) && (
                          <div
                            onClick={e => e.stopPropagation()}
                            className={`absolute top-2.5 left-2.5 z-10 ui-transition ${
                              isFileSelected || totalSelectedCount > 0
                                ? 'opacity-100'
                                : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
                            }`}
                          >
                            <Checkbox
                              checked={isFileSelected}
                              onChange={() => toggleFileSelection(f.id)}
                            />
                          </div>
                        )}
                        <div
                          onClick={e => e.stopPropagation()}
                          className="absolute top-2 right-2 z-10 flex items-center gap-0.5 bg-surface/95 backdrop-blur-xs border border-border-default shadow-xs rounded-lg p-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 ui-transition"
                        >
                          {canPreview && (
                            <IconButton label="Preview" size="sm" onClick={() => handleViewFile(f)}>
                              <EyeIcon />
                            </IconButton>
                          )}
                          <IconButton label="Download" size="sm" onClick={() => handleDownloadFile(f)}>
                            <DownloadIcon />
                          </IconButton>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 min-w-0 pt-0.5">
                        <div className="min-w-0 flex-1">
                          <div className="text-[0.875rem] font-semibold text-primary truncate" title={f.file_name}>
                            {truncateMiddle(f.file_name, 26)}
                          </div>
                          <div className="text-[0.75rem] text-muted mt-0.5 tabular-nums">
                            {formatBytes(f.file_size)}
                          </div>
                        </div>
                        {fileMenuItems.length > 0 && (
                          <div className="shrink-0" onClick={e => e.stopPropagation()}>
                            <Menu
                              header={fileHeader}
                              trigger={
                                <IconButton label="More file actions" size="sm">
                                  <MoreIcon />
                                </IconButton>
                              }
                              items={fileMenuItems}
                            />
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-table-header border-b border-border-default">
                    <tr className="h-12 text-muted font-semibold uppercase tracking-wider text-[0.75rem]">
                      <th className="w-12 px-3 py-3 text-center">
                        <Checkbox
                          checked={allSelected}
                          indeterminate={someSelected}
                          onChange={toggleAllSelection}
                        />
                      </th>
                      <th className="px-5 py-3">Name</th>
                      <th className="w-28 px-5 py-3">Size</th>
                      <th className="w-48 px-5 py-3">Modified</th>
                      <th className="w-36 px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-row">
                    {/* Sub-Folders (sorted first) */}
                    {currentSubfolders.map(f => {
                      const folderHeader = {
                        icon: <FolderIcon />,
                        iconClassName: 'bg-accent-soft text-accent-text',
                        title: f.name,
                        subtitle: 'Folder',
                      };
                      const folderMenuItems = [
                        canShareItem(f) && {
                          label: 'Permissions & Share',
                          icon: <ShieldIcon />,
                          onClick: () => setAclItem({ data: f, type: 'folder' }),
                        },
                        canEditItem(f) && {
                          label: 'Move Folder',
                          icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>,
                          onClick: () => openMoveItem(f, 'folder'),
                        },
                        (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Copy Folder',
                          icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
                          onClick: () => openCopyItem(f, 'folder'),
                        },
                        canEditItem(f) && {
                          label: 'Rename',
                          icon: <EditIcon />,
                          onClick: () => { setRenameTarget(f); setRenameName(f.name); },
                        },
                        canDeleteItem(f) && { divider: true },
                        canDeleteItem(f) && {
                          label: 'Delete Folder',
                          icon: <TrashIcon />,
                          danger: true,
                          onClick: () => handleDeleteFolderConfirm(f),
                        },
                      ].filter(Boolean);

                      return (
                        <tr
                          key={`folder-${f.id}`}
                          tabIndex={0}
                          onClick={() => openFolder(f)}
                          onDoubleClick={() => openFolder(f)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              openFolder(f);
                            }
                          }}
                          onContextMenu={(e) => {
                            if (!folderMenuItems.length) return;
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, header: folderHeader, items: folderMenuItems });
                          }}
                          className={`group h-[60px] ui-transition cursor-pointer ${
                            selectedFolders.has(f.id) ? 'bg-accent-soft/45' : 'hover:bg-row-hover'
                          }`}
                        >
                          <td className="w-12 px-3 py-2.5 text-center" onClick={e => e.stopPropagation()}>
                            {canSelectItem(f) && (
                              <Checkbox
                                checked={selectedFolders.has(f.id)}
                                onChange={() => toggleFolderSelection(f.id)}
                              />
                            )}
                          </td>
                          <td className="px-5 py-2.5 min-w-0">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-[0.625rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                                <FolderIcon />
                              </div>
                              <Tooltip content={f.name}>
                                <span className="text-[0.9375rem] font-semibold text-primary truncate">
                                  {truncateMiddle(f.name)}
                                </span>
                              </Tooltip>
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-muted tabular-nums">—</td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-muted tabular-nums">
                            {formatShortDate(f.updated_at || f.created_at)}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                              {canShareItem(f) && (
                                <IconButton label="Folder Permissions & Share" size="sm" onClick={() => setAclItem({ data: f, type: 'folder' })}>
                                  <ShieldIcon />
                                </IconButton>
                              )}
                              {folderMenuItems.length > 0 && (
                                <Menu
                                  header={folderHeader}
                                  trigger={
                                    <IconButton label="More folder actions" size="sm">
                                      <MoreIcon />
                                    </IconButton>
                                  }
                                  items={folderMenuItems}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {/* Files */}
                    {sortedFiles.map(f => {
                      const fileChipClass = getFileTypeChipClass(f.file_name);
                      const fileHeader = {
                        icon: <FileIcon />,
                        iconClassName: fileChipClass,
                        title: f.file_name,
                        subtitle: formatBytes(f.file_size),
                      };
                      const fileMenuItems = [
                        isViewableFile(f) && {
                          label: 'Preview',
                          icon: <EyeIcon />,
                          disabled: downloading === f.id,
                          onClick: () => handleViewFile(f),
                        },
                        {
                          label: 'Download',
                          icon: <DownloadIcon />,
                          onClick: () => handleDownloadFile(f),
                        },
                        canShareItem(f) && {
                          label: 'Permissions & Share',
                          icon: <ShieldIcon />,
                          onClick: () => setAclItem({ data: f, type: 'file' }),
                        },
                        canEditItem(f) && {
                          label: 'Move',
                          icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>,
                          onClick: () => openMoveItem(f, 'file'),
                        },
                        (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Copy',
                          icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
                          onClick: () => openCopyItem(f, 'file'),
                        },
                        canEditItem(f) && {
                          label: 'Rename',
                          icon: <EditIcon />,
                          onClick: () => { setRenameFileTarget(f); setRenameFileName(f.file_name); },
                        },
                        canDeleteItem(f) && { divider: true },
                        canDeleteItem(f) && {
                          label: 'Delete',
                          icon: <TrashIcon />,
                          danger: true,
                          onClick: () => handleDeleteFile(f),
                        },
                      ].filter(Boolean);

                      return (
                        <tr
                          key={f.id}
                          onContextMenu={(e) => {
                            if (!fileMenuItems.length) return;
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, header: fileHeader, items: fileMenuItems });
                          }}
                          className={`group h-[60px] ui-transition ${
                            selectedFiles.has(f.id) ? 'bg-accent-soft/45' : 'hover:bg-row-hover'
                          }`}
                        >
                          <td className="w-12 px-3 py-2.5 text-center">
                            {canSelectItem(f) && (
                              <Checkbox
                                checked={selectedFiles.has(f.id)}
                                onChange={() => toggleFileSelection(f.id)}
                              />
                            )}
                          </td>
                          <td className="px-5 py-2.5 min-w-0">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0 ${fileChipClass}`}>
                                <FileIcon />
                              </div>
                              <Tooltip content={f.file_name}>
                                <span className="text-[0.9375rem] font-semibold text-primary truncate">
                                  {truncateMiddle(f.file_name)}
                                </span>
                              </Tooltip>
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-secondary tabular-nums whitespace-nowrap">
                            {formatBytes(f.file_size)}
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-secondary tabular-nums whitespace-nowrap">
                            {formatShortDate(f.last_modified_at || f.created_at)}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 ui-transition">
                                {isViewableFile(f) && (
                                  <IconButton label="Preview" size="sm" disabled={downloading === f.id} onClick={() => handleViewFile(f)}>
                                    <EyeIcon />
                                  </IconButton>
                                )}
                                {downloading === f.id ? (
                                  <IconButton
                                    label="Cancel download"
                                    size="sm"
                                    className="text-pill-danger-text hover:bg-pill-danger-bg"
                                    onClick={() => {
                                      Object.keys(activeTransfersRef.current).forEach(k => {
                                        if (k.startsWith(`download-${f.id}`)) {
                                          activeTransfersRef.current[k].abort();
                                          delete activeTransfersRef.current[k];
                                        }
                                      });
                                    }}
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                  </IconButton>
                                ) : (
                                  <IconButton label="Download" size="sm" onClick={() => handleDownloadFile(f)}>
                                    <DownloadIcon />
                                  </IconButton>
                                )}
                                {canShareItem(f) && (
                                  <IconButton label="Permissions & Share" size="sm" onClick={() => setAclItem({ data: f, type: 'file' })}>
                                    <ShieldIcon />
                                  </IconButton>
                                )}
                              </div>
                              {fileMenuItems.length > 0 && (
                                <Menu
                                  header={fileHeader}
                                  trigger={
                                    <IconButton label="More file actions" size="sm">
                                      <MoreIcon />
                                    </IconButton>
                                  }
                                  items={fileMenuItems}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Card Footer: Item count & Total size */}
          <div className="px-5 py-3 border-t border-border-row bg-table-header flex items-center justify-between text-[0.8125rem] text-muted tabular-nums">
            <span>
              {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'} · {formatBytes(totalBytesSize)}
            </span>
            <span>
              {currentSubfolders.length} folder(s) · {sortedFiles.length} file(s)
            </span>
          </div>
        </Card>

        {/* Right-Click Context Menu (same shared Menu component) */}
        <Menu
          open={!!contextMenu}
          anchorPoint={contextMenu ? { x: contextMenu.x, y: contextMenu.y } : null}
          onClose={() => setContextMenu(null)}
          header={contextMenu?.header}
          items={contextMenu?.items || []}
        />

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          open={!!confirmDelete}
          onClose={() => !deletingItem && setConfirmDelete(null)}
          onConfirm={executeConfirmedDelete}
          loading={deletingItem}
          icon={<TrashIcon />}
          title={
            confirmDelete?.type === 'bulk'
              ? `Delete ${confirmDelete.count} item(s)`
              : confirmDelete?.type === 'folder'
              ? 'Delete Folder'
              : 'Delete File'
          }
          description={
            confirmDelete?.type === 'bulk'
              ? `Are you sure you want to delete ${confirmDelete.count} selected item(s)? Items will be moved to Trash.`
              : confirmDelete?.type === 'folder'
              ? `Are you sure you want to delete folder "${confirmDelete.item?.name}" and its contents?`
              : `Are you sure you want to delete "${confirmDelete?.item?.file_name}"?`
          }
          confirmLabel="Delete"
          variant="danger"
        />
      </div>

      {/* Create Folder Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title={selectedFolder ? `New folder in "${selectedFolder.name}"` : 'New Root Folder'}
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateFolder} loading={creating}>
              {creating ? 'Creating…' : 'Create'}
            </Button>
          </>
        }
      >
        <Input
          placeholder="Folder name"
          value={newFolderName}
          onChange={e => setNewFolderName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
          autoFocus
        />
      </Modal>

      {/* Rename Folder Modal */}
      <Modal
        isOpen={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title={renameTarget ? `Rename "${renameTarget.name}"` : ''}
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button type="button" onClick={handleRenameFolder}>Rename</Button>
          </>
        }
      >
        <Input
          placeholder="New name"
          value={renameName}
          onChange={e => setRenameName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleRenameFolder()}
          autoFocus
        />
      </Modal>

      {/* Rename File Modal */}
      <Modal
        isOpen={Boolean(renameFileTarget)}
        onClose={() => setRenameFileTarget(null)}
        title={renameFileTarget ? `Rename "${renameFileTarget.file_name}"` : ''}
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setRenameFileTarget(null)}>Cancel</Button>
            <Button type="button" onClick={handleRenameFile}>Rename</Button>
          </>
        }
      >
        <Input
          placeholder="New name"
          value={renameFileName}
          onChange={e => setRenameFileName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleRenameFile()}
          autoFocus
        />
      </Modal>

      {/* Folder Picker Modal (Move/Copy) */}
      <FolderPickerModal
        isOpen={pickerModal.isOpen}
        onClose={() => setPickerModal(p => ({ ...p, isOpen: false }))}
        title={
          pickerModal.action === 'move'
            ? `Move ${pickerModal.itemType === 'folder' ? 'Folder' : 'File'} "${pickerModal.item?.name || pickerModal.item?.file_name}" to...`
            : `Copy ${pickerModal.itemType === 'folder' ? 'Folder' : 'File'} "${pickerModal.item?.name || pickerModal.item?.file_name}" to...`
        }
        actionLabel={pickerModal.action === 'move' ? 'Move Here' : 'Copy Here'}
        workspaceId={workspaceId}
        currentFolderId={selectedFolder?.id || null}
        disabledFolderId={pickerModal.itemType === 'folder' ? pickerModal.item?.id : null}
        onConfirm={handleConfirmPicker}
      />
    </AppLayout>
  );
}

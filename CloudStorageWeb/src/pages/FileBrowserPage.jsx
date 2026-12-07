import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';
import { membersApi, aclApi } from '../api/members.js';
import { devicesApi } from '../api/devices.js';
import FolderPickerModal from '../components/FolderPickerModal.jsx';
import FileViewerModal, { isViewableFile, getMimeTypeFromExt } from '../components/FileViewerModal.jsx';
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
  Dropdown,
  SegmentedToggle,
  Skeleton,
  BrandLogo,
} from '../components/ui/index.js';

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
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40" />
      <div className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-surface border-l border-border-default shadow-card z-50 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-border-default bg-subtle space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {itemType === 'folder' ? 'Folder Sharing' : 'File Sharing'}
              </div>
              <div className="font-semibold text-base text-primary truncate mt-0.5">
                {itemType === 'folder' ? item.name : item.file_name}
              </div>
            </div>
            <IconButton label="Close" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </div>

          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Add people by email…"
              value={addEmail}
              onChange={e => { setAddEmail(e.target.value); setError(''); setSuccess(''); }}
              onKeyDown={e => e.key === 'Enter' && handleShare()}
              className="flex-1"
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
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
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
                  <div key={e.id} className="flex items-center justify-between gap-3 p-2.5 rounded-control bg-subtle border border-border-default">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={displayEmail} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-primary truncate" title={displayEmail}>
                          {displayEmail}
                        </div>
                        <div className="text-[11px] text-muted">
                          {e.access_level === 'READ' ? 'Viewer' : (e.access_level === 'WRITE' ? 'Editor' : e.access_level)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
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

        {/* General Access */}
        <div className="p-5 border-t border-border-default bg-subtle space-y-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">General Access</div>
          <div className="flex items-center gap-3">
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
      </div>
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function FileBrowserPage() {
  const { id: workspaceId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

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
  const [isOwner,         setIsOwner]         = useState(false);
  const [viewingFile,     setViewingFile]     = useState(null);
  const [viewFileBlob,    setViewFileBlob]    = useState(null);
  const [viewFileBlobUrl, setViewFileBlobUrl] = useState(null);
  const [selectedFiles,   setSelectedFiles]   = useState(new Set());
  const [selectedFolders, setSelectedFolders] = useState(new Set());
  const [viewMode,        setViewMode]        = useState('list'); // 'list' | 'grid'
  const [sortBy,          setSortBy]          = useState('name'); // 'name' | 'size' | 'date'
  const [isDragging,      setIsDragging]      = useState(false);
  const [contextMenu,     setContextMenu]     = useState(null); // { x, y, items }

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', close);
    };
  }, [contextMenu]);

  // Modal states
  const [showCreate,      setShowCreate]      = useState(false);
  const [newFolderName,   setNewFolderName]   = useState('');
  const [creating,        setCreating]        = useState(false);

  const [renameTarget,    setRenameTarget]    = useState(null);
  const [renameName,      setRenameName]      = useState('');
  const [renameFileTarget,setRenameFileTarget]= useState(null);
  const [renameFileName,  setRenameFileName]  = useState('');

  const fileInputRef = useRef(null);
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

    // For group-only members/admins, automatically enter their group's root folder as their root
    if (ws?.is_group_only) {
      const rootFolders = loadedFolders.filter(f => !f.parent_folder_id);
      if (rootFolders.length === 1) {
        setSelectedFolder(prev => prev || rootFolders[0]);
      }
    }
  }, [workspaceId]);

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
        detail: { id: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'PENDING', type: 'upload' }
      }));

      try {
        await filesApi.upload(workspaceId, selectedFilesList, selectedFolder?.id, deviceId, (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          window.dispatchEvent(new CustomEvent('local-upload', {
            detail: { id: localTaskId, name: batchName, size: totalSize, progress: percentCompleted, status: 'IN_PROGRESS', type: 'upload' }
          }));
        }, controller.signal);
        
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: batchName, size: totalSize, progress: 100, status: 'COMPLETED', type: 'upload' }
        }));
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

  async function handleDeleteFile(file) {
    if (!window.confirm(`Delete file "${file.file_name}"?`)) return;
    try {
      await filesApi.delete(workspaceId, file.id);
      setFiles(p => p.filter(f => f.id !== file.id));
      setSelectedFiles(p => {
        const next = new Set(p);
        next.delete(file.id);
        return next;
      });
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to delete file');
    }
  }

  const toggleFileSelection = (id) => {
    setSelectedFiles(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllSelection = () => {
    const selectable = files.filter(f => isOwner || f.accessLevel === 'FULL');
    if (selectedFiles.size === selectable.length) {
      setSelectedFiles(new Set());
      setSelectedFolders(new Set());
    } else {
      setSelectedFiles(new Set(selectable.map(f => f.id)));
      setSelectedFolders(new Set(currentSubfolders.filter(f => isOwner || f.accessLevel === 'FULL').map(f => f.id)));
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

  const handleBulkDelete = async () => {
    const totalCount = selectedFiles.size + selectedFolders.size;
    if (!totalCount || !window.confirm(`Delete ${totalCount} selected item(s)?`)) return;
    try {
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
    } catch (e) {
      alert('Failed to delete some items');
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

  const topbarBreadcrumbs = [
    { label: 'Workspaces', path: '/dashboard' },
    { label: workspace?.name || 'Workspace', path: `/workspaces/${workspaceId}` },
    {
      label: 'Files',
      onClick: selectedFolder ? () => setSelectedFolder(null) : undefined,
    },
    ...folderPath.map((f, idx) => ({
      label: f.name,
      onClick: idx < folderPath.length - 1 ? () => setSelectedFolder(f) : undefined,
    })),
  ];

  return (
    <AppLayout
      active="/workspaces"
      title={selectedFolder ? selectedFolder.name : 'File Browser'}
      subtitle={`${workspace?.name || 'Workspace'} · ${totalItemsCount} items`}
      breadcrumbs={topbarBreadcrumbs}
      actions={
        (!workspace?.is_group_only || !!selectedFolder) ? (
          <>
            <input
              type="file"
              multiple
              ref={fileInputRef}
              className="hidden"
              onChange={handleUploadFile}
            />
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
            <Button
              id="create-folder-btn"
              size="md"
              onClick={() => setShowCreate(true)}
            >
              <PlusIcon /> New Folder
            </Button>
          </>
        ) : null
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

      {/* ACL Drawer */}
      {aclItem && (
        <ACLDrawer
          workspaceId={workspaceId}
          item={aclItem.data}
          itemType={aclItem.type}
          onClose={() => setAclItem(null)}
          currentUserEmail={user?.email}
        />
      )}

      <div className="space-y-5">

        {error && (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {error}
          </div>
        )}

        {/* Storage Device Offline Warning Banner */}
        {!devicesLoading && !hasOnlineDevice && (
          <Card className="bg-pill-warning-bg border-warning flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-10 h-10 rounded-control bg-surface border border-warning flex items-center justify-center text-pill-warning-text shrink-0 mt-0.5 sm:mt-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
                  <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
                  <path d="M10.71 5.05A16 16 0 0 1 22.56 9" />
                  <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
              </div>
              <div>
                <div className="font-semibold text-sm text-primary flex items-center gap-2">
                  <span>Storage Device Offline</span>
                  <StatusPill variant="warning">
                    {devices.length === 0 ? 'No Device' : 'Connector Disconnected'}
                  </StatusPill>
                </div>
                <p className="text-xs text-secondary mt-0.5 mb-0">
                  {devices.length === 0
                    ? 'No host storage device is connected to this workspace. Uploads and live file downloads are disabled.'
                    : 'The host connector device is offline. Live uploads and downloads are paused until the connector starts.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  devicesApi.getByWorkspace(workspaceId)
                    .then(res => setDevices(res.data?.data || []))
                    .catch(() => {});
                }}
              >
                <RefreshIcon /> Refresh Status
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => navigate('/downloads')}
              >
                Download Connector
              </Button>
            </div>
          </Card>
        )}

        {/* Quick Access Horizontal Folder Chips (outside the table) */}
        {!loading && searchResults === null && currentSubfolders.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted px-1">
              Quick Access
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {currentSubfolders.slice(0, 8).map(f => (
                <Card
                  key={`qa-${f.id}`}
                  hover
                  padding="p-3.5"
                  onClick={() => setSelectedFolder(f)}
                  className="shrink-0 min-w-[13rem] max-w-[16rem] rounded-[0.875rem] flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-[0.75rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                    <FolderIcon />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.875rem] font-semibold text-primary truncate" title={f.name}>
                      {f.name}
                    </div>
                    <div className="text-[0.75rem] text-muted mt-0.5">
                      {f.accessLevel || 'Folder'}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Main File Card */}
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
          className={`rounded-2xl overflow-hidden flex flex-col min-h-[calc(100vh-18rem)] relative ui-transition ${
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

          {/* Toolbar Row inside File Card */}
          <div className="px-5 py-3.5 border-b border-border-default bg-surface flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              placeholder="Search files…"
              shortcut="⌘K"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="flex-1 min-w-[13rem] max-w-md"
            />

            <div className="flex items-center gap-2.5 flex-wrap">
              <SegmentedToggle
                value={viewMode}
                onChange={setViewMode}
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

              <Select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                aria-label="Sort files"
                className="w-36 h-10 text-[0.875rem]"
              >
                <option value="name">Sort: Name</option>
                <option value="size">Sort: Size</option>
                <option value="date">Sort: Modified</option>
              </Select>

              <div className="flex items-center gap-1 pl-1 border-l border-border-default">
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

                <IconButton
                  id="trash-btn"
                  label="Trash"
                  variant="ghost"
                  onClick={() => navigate(`/workspaces/${workspaceId}/trash`)}
                >
                  <TrashIcon />
                </IconButton>

                <IconButton
                  id="manage-workspace-btn"
                  label="Manage Workspace"
                  variant="ghost"
                  onClick={() => navigate(`/workspaces/${workspaceId}`)}
                >
                  <ShieldIcon />
                </IconButton>
              </div>
            </div>
          </div>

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
              <Button
                id={`acl-btn-${selectedFolder.id}`}
                variant="secondary"
                size="sm"
                onClick={() => setAclItem({ data: selectedFolder, type: 'folder' })}
              >
                <ShieldIcon /> Manage Access
              </Button>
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
                  (!workspace?.is_group_only || !!selectedFolder) ? (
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
              <div className="p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {currentSubfolders.map(f => (
                  <Card
                    key={`g-folder-${f.id}`}
                    hover
                    padding="p-4"
                    onClick={() => setSelectedFolder(f)}
                    className="rounded-[0.875rem] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-11 h-11 rounded-[0.75rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                        <FolderIcon />
                      </div>
                      <div onClick={e => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedFolders.has(f.id)}
                          onChange={() => toggleFolderSelection(f.id)}
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[0.9375rem] font-semibold text-primary truncate" title={f.name}>
                        {f.name}
                      </div>
                      <div className="text-[0.75rem] text-muted mt-0.5">Folder</div>
                    </div>
                  </Card>
                ))}
                {sortedFiles.map(f => (
                  <Card
                    key={`g-file-${f.id}`}
                    hover
                    padding="p-4"
                    className="rounded-[0.875rem] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className={`w-11 h-11 rounded-[0.75rem] flex items-center justify-center shrink-0 ${getFileTypeChipClass(f.file_name)}`}>
                        <FileIcon />
                      </div>
                      {(isOwner || f.accessLevel === 'FULL') && (
                        <Checkbox
                          checked={selectedFiles.has(f.id)}
                          onChange={() => toggleFileSelection(f.id)}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[0.9375rem] font-semibold text-primary truncate" title={f.file_name}>
                        {truncateMiddle(f.file_name, 26)}
                      </div>
                      <div className="text-[0.75rem] text-muted mt-0.5 tabular-nums">
                        {formatBytes(f.file_size)}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-table-header border-b border-border-default">
                    <tr className="h-12 text-muted font-semibold uppercase tracking-wider text-[0.75rem]">
                      <th className="w-12 px-5 py-3">
                        <Checkbox
                          checked={
                            totalItemsCount > 0 &&
                            selectedFiles.size === sortedFiles.filter(f => isOwner || f.accessLevel === 'FULL').length &&
                            selectedFolders.size === currentSubfolders.filter(f => isOwner || f.accessLevel === 'FULL').length
                          }
                          onChange={toggleAllSelection}
                        />
                      </th>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Size</th>
                      <th className="px-5 py-3">Modified</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-row">
                    {/* Sub-Folders (sorted first) */}
                    {currentSubfolders.map(f => {
                      const folderMenuItems = [
                        (isOwner || f.accessLevel === 'FULL') && {
                          label: 'Permissions & Share',
                          icon: <ShieldIcon />,
                          onClick: () => setAclItem({ data: f, type: 'folder' }),
                        },
                        (isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Move Folder',
                          onClick: () => openMoveItem(f, 'folder'),
                        },
                        (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Copy Folder',
                          onClick: () => openCopyItem(f, 'folder'),
                        },
                        (isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Rename',
                          icon: <EditIcon />,
                          onClick: () => { setRenameTarget(f); setRenameName(f.name); },
                        },
                        (isOwner || f.accessLevel === 'FULL') && { divider: true },
                        (isOwner || f.accessLevel === 'FULL') && {
                          label: 'Delete Folder',
                          icon: <TrashIcon />,
                          danger: true,
                          onClick: () => handleDeleteFolder(f),
                        },
                      ].filter(Boolean);

                      return (
                        <tr
                          key={`folder-${f.id}`}
                          onClick={() => setSelectedFolder(f)}
                          onContextMenu={(e) => {
                            if (!folderMenuItems.length) return;
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, items: folderMenuItems });
                          }}
                          className={`group h-14 ui-transition cursor-pointer ${
                            selectedFolders.has(f.id) ? 'bg-accent-soft/40' : 'hover:bg-row-hover'
                          }`}
                        >
                          <td className="px-5 py-2.5" onClick={e => e.stopPropagation()}>
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <Checkbox
                                checked={selectedFolders.has(f.id)}
                                onChange={() => toggleFolderSelection(f.id)}
                              />
                            )}
                          </td>
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-[0.625rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                                <FolderIcon />
                              </div>
                              <span className="text-[0.9375rem] font-semibold text-primary" title={f.name}>
                                {truncateMiddle(f.name)}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-muted tabular-nums">—</td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-muted tabular-nums">
                            {formatShortDate(f.updated_at || f.created_at)}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                              {(isOwner || f.accessLevel === 'FULL') && (
                                <IconButton label="Folder Permissions & Share" size="sm" onClick={() => setAclItem({ data: f, type: 'folder' })}>
                                  <ShieldIcon />
                                </IconButton>
                              )}
                              {folderMenuItems.length > 0 && (
                                <Dropdown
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
                      const fileMenuItems = [
                        (isOwner || f.accessLevel === 'FULL') && {
                          label: 'Share & Permissions',
                          icon: <ShieldIcon />,
                          onClick: () => setAclItem({ data: f, type: 'file' }),
                        },
                        (isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Move',
                          onClick: () => openMoveItem(f, 'file'),
                        },
                        (isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Copy',
                          onClick: () => openCopyItem(f, 'file'),
                        },
                        (isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && {
                          label: 'Rename',
                          icon: <EditIcon />,
                          onClick: () => { setRenameFileTarget(f); setRenameFileName(f.file_name); },
                        },
                        (isOwner || f.accessLevel === 'FULL') && { divider: true },
                        (isOwner || f.accessLevel === 'FULL') && {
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
                            setContextMenu({ x: e.clientX, y: e.clientY, items: fileMenuItems });
                          }}
                          className={`group h-14 ui-transition ${
                            selectedFiles.has(f.id) ? 'bg-accent-soft/40' : 'hover:bg-row-hover'
                          }`}
                        >
                          <td className="px-5 py-2.5">
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <Checkbox
                                checked={selectedFiles.has(f.id)}
                                onChange={() => toggleFileSelection(f.id)}
                              />
                            )}
                          </td>
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0 ${getFileTypeChipClass(f.file_name)}`}>
                                <FileIcon />
                              </div>
                              <span className="text-[0.9375rem] font-semibold text-primary" title={f.file_name}>
                                {truncateMiddle(f.file_name)}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-secondary tabular-nums">
                            {formatBytes(f.file_size)}
                          </td>
                          <td className="px-5 py-2.5 text-[0.875rem] text-secondary tabular-nums">
                            {formatShortDate(f.last_modified_at || f.created_at)}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1">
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
                              {fileMenuItems.length > 0 && (
                                <Dropdown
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
              {currentSubfolders.length} folder(s) · {sortedFiles.length} file(s)
            </span>
            <span>Total size: {formatBytes(totalBytesSize)}</span>
          </div>
        </Card>

        {/* Right-Click Context Menu */}
        {contextMenu && (
          <div
            style={{ top: contextMenu.y, left: contextMenu.x }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 min-w-[12.5rem] bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover py-1.5"
          >
            {contextMenu.items.map((item, idx) =>
              item.divider ? (
                <div key={idx} className="my-1 border-t border-border-row" />
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setContextMenu(null);
                    item.onClick?.();
                  }}
                  className={`w-full px-3.5 py-2 text-left text-[0.875rem] font-medium flex items-center gap-2.5 hover:bg-row-hover bg-transparent border-none cursor-pointer ui-transition ${
                    item.danger ? 'text-danger' : 'text-primary'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              )
            )}
          </div>
        )}

        {/* Floating Bulk Action Bar */}
        {totalSelectedCount > 0 && (
          <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full bg-surface border border-border-default shadow-card-hover flex items-center gap-3 ui-modal-in">
            <span className="text-[0.875rem] font-semibold text-primary pl-1 tabular-nums">
              {totalSelectedCount} selected
            </span>
            <div className="h-4 w-px bg-border-default" />
            {selectedFiles.size > 0 && (
              <Button size="sm" variant="secondary" onClick={handleBulkDownload}>
                <DownloadIcon /> Download
              </Button>
            )}
            {selectedFiles.size === 1 && selectedFolders.size === 0 && (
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
            )}
            <Button size="sm" variant="danger" onClick={handleBulkDelete}>
              <TrashIcon /> Delete
            </Button>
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
        )}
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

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
} from '../components/ui/index.js';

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
    } else {
      setSelectedFiles(new Set(selectable.map(f => f.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedFiles.size} selected files?`)) return;
    try {
      for (const id of selectedFiles) {
        await filesApi.delete(workspaceId, id);
      }
      setFiles(p => p.filter(f => !selectedFiles.has(f.id)));
      setSelectedFiles(new Set());
    } catch (e) {
      alert('Failed to delete some files');
    }
  };

  // Build folder path from root
  const folderPath = [];
  let curr = selectedFolder;
  while (curr) {
    folderPath.unshift(curr);
    curr = folders.find(f => f.id === curr.parent_folder_id);
  }

  return (
    <AppLayout
      active="/workspaces"
      breadcrumbs={[
        { label: 'Workspaces', path: '/dashboard' },
        { label: workspace?.name || 'Workspace', path: `/workspaces/${workspaceId}` },
        { label: selectedFolder ? selectedFolder.name : 'Files' },
      ]}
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

      <div className="space-y-6">
        {/* Merged Header & Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[13.5px] font-medium text-secondary mb-2 flex-wrap">
              {!(workspace?.is_group_only && folders.filter(f => !f.parent_folder_id).length === 1) && (
                <span
                  onClick={() => setSelectedFolder(null)}
                  className={`cursor-pointer hover:text-accent-text ui-transition ${!selectedFolder ? 'text-primary font-semibold' : 'text-secondary'}`}
                >
                  {workspace?.is_group_only ? 'Groups' : 'Root'}
                </span>
              )}
              {folderPath.map((f, idx) => (
                <React.Fragment key={f.id}>
                  {(idx > 0 || !(workspace?.is_group_only && folders.filter(fd => !fd.parent_folder_id).length === 1)) && <span className="text-muted">/</span>}
                  <span
                    onClick={() => setSelectedFolder(f)}
                    className={`cursor-pointer hover:text-accent-text ui-transition ${selectedFolder?.id === f.id ? 'text-primary font-semibold' : 'text-secondary'}`}
                  >
                    {f.name}
                  </span>
                </React.Fragment>
              ))}
            </div>

            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] leading-tight text-primary m-0">
              {selectedFolder ? selectedFolder.name : 'File Browser'}
            </h1>
            <p className="text-[14.5px] text-muted mt-1 mb-0">
              {workspace?.name} · {folders.length} folders
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {selectedFiles.size > 0 && (
              <Button variant="danger" size="md" onClick={handleBulkDelete}>
                <TrashIcon /> Delete {selectedFiles.size}
              </Button>
            )}

            <SearchInput
              placeholder="Search files…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full sm:w-64"
            />

            <Button
              id="manage-workspace-btn"
              variant="secondary"
              size="md"
              onClick={() => navigate(`/workspaces/${workspaceId}`)}
            >
              <ShieldIcon /> Manage
            </Button>

            <Button
              id="transfers-btn"
              variant="secondary"
              size="md"
              onClick={() => navigate(`/workspaces/${workspaceId}/progress`)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="m7 16-4-4 4-4"/><path d="M3 12h18"/><path d="m17 8 4 4-4 4"/></svg> Transfers
            </Button>

            <Button
              id="trash-btn"
              variant="secondary"
              size="md"
              onClick={() => navigate(`/workspaces/${workspaceId}/trash`)}
            >
              <TrashIcon /> Trash
            </Button>

            <input
              type="file"
              multiple
              ref={fileInputRef}
              className="hidden"
              onChange={handleUploadFile}
            />

            {(!workspace?.is_group_only || !!selectedFolder) && (
              <>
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
            )}
          </div>
        </div>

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

        {/* Content Table Card */}
        <Card padding="none" className="rounded-2xl overflow-hidden flex flex-col min-h-[500px]">
          {selectedFolder && (
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-default bg-subtle">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                  <FolderIcon open />
                </div>
                <div>
                  <div className="font-semibold text-[15px] text-primary">{selectedFolder.name}</div>
                  <div className="text-[13px] text-muted tabular-nums">{files.length} files</div>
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

          {/* Quick Access Folder Cards */}
          {!loading && searchResults === null && (() => {
            const currentSubfolders = folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null));
            if (currentSubfolders.length === 0) return null;
            return (
              <div className="px-6 py-5 border-b border-border-default">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-3.5">
                  Quick Access
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {currentSubfolders.slice(0, 4).map(f => (
                    <button
                      key={`qa-${f.id}`}
                      type="button"
                      onClick={() => setSelectedFolder(f)}
                      className="flex items-center gap-3.5 p-3.5 rounded-[14px] bg-subtle border border-border-default hover:border-accent/40 hover:bg-surface-hover text-left ui-transition cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-[12px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                        <FolderIcon />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-semibold text-primary truncate">{f.name}</div>
                        <div className="text-[12.5px] text-muted mt-0.5">{f.accessLevel || 'Folder'}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Table or Empty State */}
          {loading ? (
            <div className="text-center py-24 text-muted text-[15px]">Loading items…</div>
          ) : searchResults !== null ? (
            <div>
              <div className="px-6 py-3.5 text-[14px] text-secondary border-b border-border-default bg-subtle flex items-center justify-between">
                <span>{searchResults.length} search result(s) for "{searchQuery.trim()}"</span>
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
                        <tr key={f.id} className="h-[62px] hover:bg-row-hover ui-transition">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3.5">
                              <div className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${getFileTypeChipClass(f.file_name)}`}>
                                <FileIcon />
                              </div>
                              <span className="text-[15px] font-semibold text-primary">{f.file_name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[14px] text-secondary">{f.relative_path}</td>
                          <td className="px-5 py-3.5 text-[14px] text-secondary tabular-nums">{formatBytes(f.file_size)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            files.length === 0 && folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).length === 0 ? (
              <EmptyState
                icon={<FolderIcon />}
                title="This folder is empty"
                description="Upload files or create sub-folders to get started."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-table-header border-b border-border-default">
                    <tr className="h-12 text-muted font-semibold uppercase tracking-wider text-[12.5px]">
                      <th className="w-12 px-5 py-3">
                        <Checkbox
                          checked={
                            files.filter(f => isOwner || f.accessLevel === 'FULL').length > 0 &&
                            selectedFiles.size === files.filter(f => isOwner || f.accessLevel === 'FULL').length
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
                    {/* Sub-Folders */}
                    {folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).map(f => {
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
                          className="h-[62px] hover:bg-row-hover ui-transition cursor-pointer"
                        >
                          <td className="px-5 py-3.5"></td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3.5">
                              <div className="w-11 h-11 rounded-[14px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                                <FolderIcon />
                              </div>
                              <span className="text-[15px] font-semibold text-primary">{f.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[14px] text-muted tabular-nums">—</td>
                          <td className="px-5 py-3.5 text-[14px] text-muted tabular-nums">—</td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                              {(isOwner || f.accessLevel === 'FULL') && (
                                <IconButton label="Folder Permissions & Share" size="md" onClick={() => setAclItem({ data: f, type: 'folder' })}>
                                  <ShieldIcon />
                                </IconButton>
                              )}
                              {folderMenuItems.length > 0 && (
                                <Dropdown
                                  trigger={
                                    <IconButton label="More folder actions" size="md">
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
                    {files.map(f => {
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
                        <tr key={f.id} className="h-[62px] hover:bg-row-hover ui-transition">
                          <td className="px-5 py-3.5">
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <Checkbox
                                checked={selectedFiles.has(f.id)}
                                onChange={() => toggleFileSelection(f.id)}
                              />
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3.5">
                              <div className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${getFileTypeChipClass(f.file_name)}`}>
                                <FileIcon />
                              </div>
                              <span className="text-[15px] font-semibold text-primary">{f.file_name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[14px] text-secondary tabular-nums">{formatBytes(f.file_size)}</td>
                          <td className="px-5 py-3.5 text-[14px] text-secondary tabular-nums">
                            {new Date(f.last_modified_at || f.created_at).toLocaleString()}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isViewableFile(f) && (
                                <IconButton label="Preview" size="md" disabled={downloading === f.id} onClick={() => handleViewFile(f)}>
                                  <EyeIcon />
                                </IconButton>
                              )}
                              {downloading === f.id ? (
                                <IconButton
                                  label="Cancel download"
                                  size="md"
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
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                </IconButton>
                              ) : (
                                <IconButton label="Download" size="md" onClick={() => handleDownloadFile(f)}>
                                  <DownloadIcon />
                                </IconButton>
                              )}
                              {fileMenuItems.length > 0 && (
                                <Dropdown
                                  trigger={
                                    <IconButton label="More file actions" size="md">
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
            )
          )}
        </Card>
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

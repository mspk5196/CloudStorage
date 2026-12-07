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
      <div onClick={onClose} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40" />
      <div className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {itemType === 'folder' ? 'Folder Sharing' : 'File Sharing'}
              </div>
              <div className="font-bold text-base text-slate-900 dark:text-slate-100 truncate mt-0.5">
                {itemType === 'folder' ? item.name : item.file_name}
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <CloseIcon />
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="email"
              placeholder="Add people by email…"
              value={addEmail}
              onChange={e => { setAddEmail(e.target.value); setError(''); setSuccess(''); }}
              onKeyDown={e => e.key === 'Enter' && handleShare()}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <select
              value={addLevel}
              onChange={e => setAddLevel(e.target.value)}
              className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none"
            >
              <option value="READ">Viewer</option>
              <option value="WRITE">Editor</option>
            </select>
            <button
              onClick={handleShare}
              disabled={saving || !addEmail}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? '…' : 'Share'}
            </button>
          </div>

          {error && <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">{error}</div>}
          {success && <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">{success}</div>}
        </div>

        {/* Granted Users */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">People with access</div>
          {loading ? (
            <div className="text-center py-6 text-xs text-slate-400">Loading access list…</div>
          ) : entries.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400">Only workspace members have access.</div>
          ) : (
            <div className="space-y-2">
              {entries.map(e => {
                const displayEmail = e.email || e.grantee_email || e.auth_user_id || 'User';
                const initial = (displayEmail[0] || 'U').toUpperCase();
                return (
                  <div key={e.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate" title={displayEmail}>
                          {displayEmail}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {e.access_level === 'READ' ? 'Viewer' : (e.access_level === 'WRITE' ? 'Editor' : e.access_level)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={e.access_level}
                        onChange={ev => handleUpdateLevel(e, ev.target.value)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none"
                      >
                        <option value="READ">Viewer</option>
                        <option value="WRITE">Editor</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRevokeById(e.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Remove Access"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* General Access */}
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">General Access</div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <ShieldIcon />
            </div>
            <div className="flex-1 min-w-0">
              <select
                value={linkEnabled ? 'ANYONE' : 'RESTRICTED'}
                onChange={e => handleLinkUpdate(e.target.value === 'ANYONE', linkLevel)}
                disabled={linkSaving}
                className="w-full bg-transparent font-bold text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              >
                <option value="RESTRICTED">Restricted</option>
                <option value="ANYONE">Anyone with the link</option>
              </select>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {linkEnabled ? 'Anyone on the web with this link can view' : 'Only invited members can access'}
              </div>
            </div>
          </div>

          <button
            onClick={copyLink}
            disabled={!shareUrl}
            className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 disabled:opacity-40'
            }`}
          >
            {copied ? 'Link Copied!' : 'Copy Link'}
          </button>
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

      <div className="space-y-5">
        {/* Breadcrumb Path & Header Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div>
            {/* Breadcrumbs */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 flex-wrap">
              {!(workspace?.is_group_only && folders.filter(f => !f.parent_folder_id).length === 1) && (
                <span
                  onClick={() => setSelectedFolder(null)}
                  className={`cursor-pointer hover:text-blue-500 transition-colors ${!selectedFolder ? 'text-blue-600 dark:text-blue-400' : ''}`}
                >
                  {workspace?.is_group_only ? 'Groups' : 'Root'}
                </span>
              )}
              {folderPath.map((f, idx) => (
                <React.Fragment key={f.id}>
                  {(idx > 0 || !(workspace?.is_group_only && folders.filter(fd => !fd.parent_folder_id).length === 1)) && <span>/</span>}
                  <span
                    onClick={() => setSelectedFolder(f)}
                    className={`cursor-pointer hover:text-blue-500 transition-colors ${selectedFolder?.id === f.id ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}`}
                  >
                    {f.name}
                  </span>
                </React.Fragment>
              ))}
            </div>

            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {selectedFolder ? selectedFolder.name : 'File Browser'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {workspace?.name} · {folders.length} folders
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {selectedFiles.size > 0 && (
              <button
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20 transition-all cursor-pointer"
                onClick={handleBulkDelete}
              >
                <TrashIcon /> Delete {selectedFiles.size}
              </button>
            )}

            <button
              id="transfers-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              onClick={() => navigate(`/workspaces/${workspaceId}/progress`)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Transfers
            </button>

            <button
              id="trash-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              onClick={() => navigate(`/workspaces/${workspaceId}/trash`)}
            >
              <TrashIcon /> Trash
            </button>

            <input
              type="search"
              placeholder="Search files…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-44 sm:w-56 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />

            <input
              type="file"
              multiple
              ref={fileInputRef}
              className="hidden"
              onChange={handleUploadFile}
            />

            {(!workspace?.is_group_only || !!selectedFolder) && (
              <>
                <button
                  id="upload-file-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                  onClick={() => {
                    if (!hasOnlineDevice) {
                      alert("Cannot upload files: The storage device for this workspace is offline. Please start the MyStor Connector app on your host machine.");
                      return;
                    }
                    fileInputRef.current?.click();
                  }}
                >
                  <UploadIcon /> Upload
                </button>

                <button
                  id="create-folder-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                  onClick={() => setShowCreate(true)}
                >
                  <PlusIcon /> New Folder
                </button>
              </>
            )}
          </div>
        </div>

        {error && <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">{error}</div>}

        {/* ── Storage Device Offline Warning Banner ── */}
        {!devicesLoading && !hasOnlineDevice && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm animate-fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Storage Device Offline</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                    {devices.length === 0 ? 'No Device' : 'Connector Disconnected'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {devices.length === 0
                    ? 'No host storage device is connected to this workspace. Uploads and live file downloads are disabled.'
                    : 'The host connector device is offline. Live uploads and downloads are paused until the connector starts.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
              <button
                type="button"
                onClick={() => {
                  devicesApi.getByWorkspace(workspaceId)
                    .then(res => setDevices(res.data?.data || []))
                    .catch(() => {});
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RefreshIcon /> Refresh Status
              </button>
              <button
                type="button"
                onClick={() => navigate('/downloads')}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-colors cursor-pointer"
              >
                Download Connector
              </button>
            </div>
          </div>
        )}

        {/* Content Table Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
          {/* Active folder bar */}
          {selectedFolder && (
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              <div className="flex items-center gap-2">
                <span className="text-blue-500"><FolderIcon open /></span>
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{selectedFolder.name}</span>
                <span className="text-xs text-slate-400">· {files.length} files</span>
              </div>
              <button
                id={`acl-btn-${selectedFolder.id}`}
                onClick={() => setAclItem({ data: selectedFolder, type: 'folder' })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors cursor-pointer"
              >
                <ShieldIcon /> Manage Access
              </button>
            </div>
          )}

          {/* Table or Empty State */}
          {loading ? (
            <div className="text-center py-24 text-slate-400 text-xs">Loading items…</div>
          ) : searchResults !== null ? (
            <div>
              <div className="px-5 py-3 text-xs text-slate-400 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span>{searchResults.length} search result(s) for "{searchQuery.trim()}"</span>
                <button
                  onClick={() => { setSearchQuery(''); setSearchResults(null); }}
                  className="text-blue-500 hover:underline cursor-pointer"
                >
                  Clear Search
                </button>
              </div>
              {searchResults.length === 0 ? (
                <div className="text-center py-20 text-slate-400 text-xs">No files match your search.</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {searchResults.map(f => (
                      <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className="text-blue-400"><FileIcon /></span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{f.file_name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-400">{f.relative_path}</td>
                        <td className="px-5 py-3 text-slate-400">{formatBytes(f.file_size)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            files.length === 0 && folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).length === 0 ? (
              <div className="text-center py-24 text-slate-400 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <FolderIcon />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">This folder is empty</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Upload files or create sub-folders to get started.</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="w-10 px-5 py-3">
                        <input
                          type="checkbox"
                          checked={
                            files.filter(f => isOwner || f.accessLevel === 'FULL').length > 0 &&
                            selectedFiles.size === files.filter(f => isOwner || f.accessLevel === 'FULL').length
                          }
                          onChange={toggleAllSelection}
                          className="rounded border-slate-700 text-blue-600 focus:ring-0"
                        />
                      </th>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Size</th>
                      <th className="px-5 py-3">Modified</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {/* Sub-Folders */}
                    {folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).map(f => (
                      <tr
                        key={`folder-${f.id}`}
                        onClick={() => setSelectedFolder(f)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3.5"></td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="text-blue-500"><FolderIcon /></span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{f.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-400">—</td>
                        <td className="px-5 py-3.5 text-slate-400">—</td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button onClick={() => setAclItem({ data: f, type: 'folder' })} className="p-1.5 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer" title="Folder Permissions & Share">
                                <ShieldIcon />
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openMoveItem(f, 'folder')} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors" title="Move Folder">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openCopyItem(f, 'folder')} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors" title="Copy Folder">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => { setRenameTarget(f); setRenameName(f.name); }} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors" title="Rename Folder">
                                <EditIcon />
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button onClick={() => handleDeleteFolder(f)} className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors" title="Delete Folder">
                                <TrashIcon />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {/* Files */}
                    {files.map(f => (
                      <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3">
                          {(isOwner || f.accessLevel === 'FULL') && (
                            <input
                              type="checkbox"
                              checked={selectedFiles.has(f.id)}
                              onChange={() => toggleFileSelection(f.id)}
                              className="rounded border-slate-700 text-blue-600 focus:ring-0"
                            />
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className="text-blue-400"><FileIcon /></span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{f.file_name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-400 font-mono text-[11px]">{formatBytes(f.file_size)}</td>
                        <td className="px-5 py-3 text-slate-400">
                          {new Date(f.last_modified_at || f.created_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button onClick={() => setAclItem({ data: f, type: 'file' })} className="p-1.5 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer" title="Share">
                                <ShieldIcon />
                              </button>
                            )}
                            {isViewableFile(f) && (
                              <button onClick={() => handleViewFile(f)} disabled={downloading === f.id} className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors cursor-pointer" title="View">
                                <EyeIcon />
                              </button>
                            )}
                            {downloading === f.id ? (
                              <button
                                onClick={() => {
                                  Object.keys(activeTransfersRef.current).forEach(k => {
                                    if (k.startsWith(`download-${f.id}`)) {
                                      activeTransfersRef.current[k].abort();
                                      delete activeTransfersRef.current[k];
                                    }
                                  });
                                }}
                                className="p-1.5 text-rose-500 hover:text-rose-400 transition-colors cursor-pointer"
                                title="Cancel download"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                              </button>
                            ) : (
                              <button onClick={() => handleDownloadFile(f)} className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors cursor-pointer" title="Download">
                                <DownloadIcon />
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openMoveItem(f, 'file')} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer" title="Move">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openCopyItem(f, 'file')} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer" title="Copy">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => { setRenameFileTarget(f); setRenameFileName(f.file_name); }} className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer" title="Rename">
                                <EditIcon />
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button onClick={() => handleDeleteFile(f)} className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer" title="Delete">
                                <TrashIcon />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>

      {/* ── Create Folder Modal ── */}
      {showCreate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {selectedFolder ? `New folder in "${selectedFolder.name}"` : 'New Root Folder'}
            </h3>
            <input
              placeholder="Folder name"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                onClick={handleCreateFolder}
                disabled={creating}
              >
                {creating ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Rename Folder Modal ── */}
      {renameTarget && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setRenameTarget(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Rename "{renameTarget.name}"</h3>
            <input
              placeholder="New name"
              value={renameName}
              onChange={e => setRenameName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleRenameFolder()}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setRenameTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
                onClick={handleRenameFolder}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Rename File Modal ── */}
      {renameFileTarget && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setRenameFileTarget(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Rename "{renameFileTarget.file_name}"</h3>
            <input
              placeholder="New name"
              value={renameFileName}
              onChange={e => setRenameFileName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleRenameFile()}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setRenameFileTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
                onClick={handleRenameFile}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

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

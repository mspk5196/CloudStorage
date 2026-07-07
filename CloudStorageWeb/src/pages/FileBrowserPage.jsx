import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Sidebar } from './DashboardPage.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';
import { membersApi, aclApi } from '../api/members.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const FolderIcon = ({ open }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={open ? 'rgba(59,130,246,0.3)' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);
const FileIcon = ({ ext }) => (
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
const UploadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const ChevronRight = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m9 18 6-6-6-6"/>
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
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
  </svg>
);
const ShieldIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
const ArrowLeftIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>
  </svg>
);

// ── Helpers ────────────────────────────────────────────────────────────────
function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}
function timeAgo(d) {
  if (!d) return '—';
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// Build a nested folder tree from a flat list
function buildTree(folders, parentId = null) {
  return folders
    .filter(f => (f.parent_folder_id ?? null) === parentId)
    .map(f => ({ ...f, children: buildTree(folders, f.id) }));
}

// ── Folder Tree node ───────────────────────────────────────────────────────
function FolderNode({ node, depth, selected, onSelect, onDelete, onRename, isOwner }) {
  const [open, setOpen] = useState(depth === 0);
  const hasChildren = node.children.length > 0;
  const isSelected = selected?.id === node.id;

  return (
    <div>
      <div
        onClick={() => { setOpen(o => !o); onSelect(node); }}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: `6px 8px 6px ${8 + depth * 16}px`,
          borderRadius: 6, cursor: 'pointer',
          background: isSelected ? 'rgba(59,130,246,0.12)' : 'transparent',
          color: isSelected ? 'var(--accent-blue)' : 'var(--text-secondary)',
          transition: 'background 0.15s',
          userSelect: 'none',
        }}
        onMouseOver={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
        onMouseOut={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{ opacity: hasChildren ? 1 : 0, transform: open ? 'rotate(90deg)' : '', transition: 'transform 0.15s', display: 'inline-flex' }}>
          <ChevronRight />
        </span>
        <span style={{ color: isSelected ? 'var(--accent-blue)' : '#94A3B8' }}><FolderIcon open={open && isSelected} /></span>
        <span style={{ flex: 1, fontSize: '0.8125rem', fontWeight: isSelected ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.name}</span>
        {isOwner && isSelected && (
          <span style={{ display: 'flex', gap: 2 }} onClick={e => e.stopPropagation()}>
            <button onClick={() => onRename(node)} title="Rename" style={iconBtn}><EditIcon /></button>
            <button onClick={() => onDelete(node)} title="Delete" style={{ ...iconBtn, color: '#ef4444' }}><TrashIcon /></button>
          </span>
        )}
      </div>
      {open && node.children.map(child => (
        <FolderNode key={child.id} node={child} depth={depth + 1} selected={selected}
          onSelect={onSelect} onDelete={onDelete} onRename={onRename} isOwner={isOwner} />
      ))}
    </div>
  );
}

const iconBtn = {
  background: 'transparent', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 4,
  display: 'inline-flex', alignItems: 'center',
};

// ── File Viewer Modal ──────────────────────────────────────────────────────
function FileViewerModal({ file, blobUrl, textContent, onClose }) {
  if (!file) return null;
  const ext = file.file_extension?.toLowerCase() || '';
  
  let content = null;
  
  if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext)) {
    content = <img src={blobUrl} style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }} alt={file.file_name} />;
  } else if (['.mp4', '.webm', '.ogg'].includes(ext)) {
    content = <video src={blobUrl} controls style={{ maxWidth: '100%', maxHeight: '80vh' }} />;
  } else if (['.mp3', '.wav'].includes(ext)) {
    content = <audio src={blobUrl} controls style={{ width: '400px' }} />;
  } else if (ext === '.pdf') {
    content = <iframe src={blobUrl} style={{ width: '100%', height: '80vh', border: 'none' }} title={file.file_name} />;
  } else if (textContent !== null) {
    content = <pre style={{ width: '100%', height: '80vh', overflow: 'auto', background: 'var(--bg-input)', padding: 16, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{textContent}</pre>;
  } else {
    content = (
      <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
        <p>Preview not available for this file type.</p>
        <p style={{ marginTop: 8 }}>Please download it to view.</p>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--bg-card)', border: '1px solid var(--border-default)',
        borderRadius: 14, padding: 24, width: '90%', maxWidth: 1000,
        display: 'flex', flexDirection: 'column', gap: 16
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{file.file_name}</h3>
          <button onClick={onClose} style={iconBtn}><CloseIcon /></button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, minHeight: 200 }}>
          {content}
        </div>
      </div>
    </div>
  );
}

// ── ACL Drawer ─────────────────────────────────────────────────────────────
function ACLDrawer({ workspaceId, item, itemType, members, onClose }) {
  const [entries, setEntries]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [addEmail, setAddEmail]     = useState('');
  const [addLevel, setAddLevel]     = useState('READ');
  const [addLimit, setAddLimit]     = useState('');
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');

  useEffect(() => {
    setLoading(true);
    const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
    getFn(workspaceId, item.id)
      .then(r => setEntries(r.data?.data || []))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [item.id, workspaceId, itemType]);

  function memberName(authUserId) {
    const m = members.find(m => m.auth_user_id === authUserId);
    return m ? (m.name || m.email || authUserId) : authUserId;
  }

  async function handleAddOrUpdate(existingUserId = null) {
    setSaving(true); setError('');
    try {
      let userId = existingUserId;
      if (!userId) {
        const found = members.find(m => m.email === addEmail || m.auth_user_id === addEmail);
        if (!found) { setError('Member not found in workspace. Add them first.'); setSaving(false); return; }
        userId = found.auth_user_id;
      }
      
      if (itemType === 'folder') {
        const limitBytes = addLimit ? parseInt(addLimit) * 1024 * 1024 : null;
        await aclApi.setAccess(workspaceId, item.id, userId, addLevel, limitBytes);
      } else {
        await aclApi.setFileAccess(workspaceId, item.id, userId, addLevel);
      }

      const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
      const r = await getFn(workspaceId, item.id);
      setEntries(r.data?.data || []);
      setAddEmail(''); setAddLimit('');
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update access');
    } finally { setSaving(false); }
  }

  async function handleRevoke(authUserId) {
    if (itemType === 'folder') {
      await aclApi.revokeAccess(workspaceId, item.id, authUserId);
    } else {
      await aclApi.revokeFileAccess(workspaceId, item.id, authUserId);
    }
    setEntries(p => p.filter(e => e.auth_user_id !== authUserId));
  }

  const levelColor = { READ: '#60a5fa', WRITE: '#f59e0b', FULL: '#10b981' };

  return (
    <div style={{
      position: 'fixed', top: 0, right: 0, bottom: 0, width: 380,
      background: 'var(--bg-secondary)', borderLeft: '1px solid var(--border-default)',
      display: 'flex', flexDirection: 'column', zIndex: 50,
      boxShadow: '-8px 0 32px rgba(0,0,0,0.4)',
      animation: 'slideIn 0.2s ease',
    }}>
      <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

      {/* Header */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border-default)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{itemType === 'folder' ? 'Folder Access' : 'File Access'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
              <ShieldIcon /> {itemType === 'folder' ? item.name : item.file_name}
            </div>
          </div>
          <button onClick={onClose} style={{ ...iconBtn, color: 'var(--text-muted)' }}><CloseIcon /></button>
        </div>
      </div>

      {/* Current ACL entries */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Access</div>
        {loading ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Loading…</div>
        ) : entries.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', padding: '12px 0' }}>No explicit permissions set. Workspace members have default access based on their role.</div>
        ) : entries.map(e => (
          <div key={e.auth_user_id} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', background: 'rgba(255,255,255,0.03)',
            borderRadius: 8, marginBottom: 6, border: '1px solid var(--border-default)',
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%', background: 'var(--gradient-brand)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.8rem', fontWeight: 700, color: 'white', flexShrink: 0,
            }}>{memberName(e.auth_user_id)[0]?.toUpperCase() || 'U'}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {memberName(e.auth_user_id)}
              </div>
              {e.storage_limit_bytes && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Limit: {formatBytes(e.storage_limit_bytes)}</div>
              )}
            </div>
            <select
              value={e.access_level}
              onChange={async ev => {
                if (itemType === 'folder') {
                  await aclApi.setAccess(workspaceId, item.id, e.auth_user_id, ev.target.value, e.storage_limit_bytes);
                } else {
                  await aclApi.setFileAccess(workspaceId, item.id, e.auth_user_id, ev.target.value);
                }
                setEntries(p => p.map(x => x.auth_user_id === e.auth_user_id ? { ...x, access_level: ev.target.value } : x));
              }}
              style={{
                background: 'var(--bg-secondary)', border: `1px solid ${levelColor[e.access_level]}`,
                color: levelColor[e.access_level], borderRadius: 6, padding: '3px 6px',
                fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
              }}
            >
              <option value="READ">READ</option>
              <option value="WRITE">WRITE</option>
              <option value="FULL">FULL</option>
            </select>
            <button onClick={() => handleRevoke(e.auth_user_id)} style={{ ...iconBtn, color: '#ef4444' }}><TrashIcon /></button>
          </div>
        ))}
      </div>

      {/* Add member section */}
      <div style={{ padding: 16, borderTop: '1px solid var(--border-default)', background: 'rgba(0,0,0,0.15)' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Grant Access</div>
        <select
          value={addEmail}
          onChange={e => setAddEmail(e.target.value)}
          className="form-input"
          style={{ marginBottom: 8, fontSize: '0.8125rem' }}
        >
          <option value="">Select member…</option>
          {members.map(m => (
            <option key={m.auth_user_id} value={m.auth_user_id}>
              {m.name ? `${m.name} (${m.email})` : m.email || m.auth_user_id}
            </option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <select value={addLevel} onChange={e => setAddLevel(e.target.value)} className="form-input" style={{ flex: 1, fontSize: '0.8125rem' }}>
            <option value="READ">READ</option>
            <option value="WRITE">WRITE</option>
            <option value="FULL">FULL</option>
          </select>
          <input type="number" placeholder="Limit (MB)" value={addLimit} onChange={e => setAddLimit(e.target.value)}
            className="form-input" style={{ flex: 1, fontSize: '0.8125rem' }} min="0" />
        </div>
        {error && <div style={{ color: '#fca5a5', fontSize: '0.75rem', marginBottom: 8 }}>{error}</div>}
        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: '9px', fontSize: '0.8125rem' }}
          onClick={() => handleAddOrUpdate()}
          disabled={saving || !addEmail}
        >
          {saving ? 'Saving…' : 'Grant Access'}
        </button>
      </div>
    </div>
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
  const [selectedFolder,  setSelectedFolder]  = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [filesLoading,    setFilesLoading]    = useState(false);
  const [error,           setError]           = useState('');
  const [aclItem,         setAclItem]         = useState(null);  // { data, type: 'file' | 'folder' }
  const [isOwner,         setIsOwner]         = useState(false);
  const [viewingFile,     setViewingFile]     = useState(null);
  const [viewFileBlobUrl, setViewFileBlobUrl] = useState(null);
  const [viewFileTextContent, setViewFileTextContent] = useState(null);
  const [selectedFiles,   setSelectedFiles]   = useState(new Set());

  // Create folder modal state
  const [showCreate,   setShowCreate]   = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creating,     setCreating]     = useState(false);

  // Rename state
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameName, setRenameName] = useState('');
  const [renameFileTarget, setRenameFileTarget] = useState(null);
  const [renameFileName, setRenameFileName] = useState('');

  // File features
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(null);

  const loadFolders = useCallback(async () => {
    const [wsRes, fRes, mRes] = await Promise.all([
      workspacesApi.getOne(workspaceId),
      foldersApi.getByWorkspace(workspaceId),
      workspacesApi.getMembers(workspaceId).catch(() => ({ data: { data: [] } })),
    ]);
    const ws = wsRes.data?.data;
    setWorkspace(ws);
    setIsOwner(!!ws?.is_owner);
    setFolders(fRes.data?.data || []);
    setMembers(mRes.data?.data || []);
  }, [workspaceId]);

  useEffect(() => {
    setLoading(true);
    loadFolders().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [loadFolders]);

  // Load files when folder changes
  useEffect(() => {
    if (!workspaceId) return;
    setFilesLoading(true);
    setSelectedFiles(new Set());
    filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' })
      .then(r => setFiles(r.data?.data || []))
      .catch(() => setFiles([]))
      .finally(() => setFilesLoading(false));
  }, [selectedFolder, workspaceId]);

  async function handleCreateFolder() {
    if (!newFolderName.trim()) return;
    setCreating(true);
    try {
      await foldersApi.create(workspaceId, {
        name: newFolderName,
        parentFolderId: selectedFolder?.id || null,
      });
      setNewFolderName(''); setShowCreate(false);
      await loadFolders();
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
    const selectedFiles = Array.from(e.target.files);
    if (!selectedFiles.length || !workspace) {
      e.target.value = null;
      return;
    }

    if (selectedFiles.length > 50) {
      alert("You can only upload up to 50 files at once.");
      e.target.value = null;
      return;
    }

    try {
      const deviceId = selectedFolder?.device_id || '';
      
      const localTaskId = `local-${Date.now()}-batch`;
      const totalSize = selectedFiles.reduce((acc, file) => acc + file.size, 0);
      const batchName = selectedFiles.length === 1 ? selectedFiles[0].name : `${selectedFiles.length} files`;

      window.dispatchEvent(new CustomEvent('local-upload', {
        detail: { id: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'PENDING' }
      }));

      try {
        await filesApi.upload(workspaceId, selectedFiles, selectedFolder?.id, deviceId, (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          window.dispatchEvent(new CustomEvent('local-upload', {
            detail: { id: localTaskId, name: batchName, size: totalSize, progress: percentCompleted, status: 'IN_PROGRESS' }
          }));
        });
        
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: batchName, size: totalSize, progress: 100, status: 'COMPLETED' }
        }));
      } catch (e) {
        window.dispatchEvent(new CustomEvent('local-upload', {
          detail: { id: localTaskId, name: batchName, size: totalSize, progress: 0, status: 'FAILED' }
        }));
        throw e;
      }
      
      // Refresh file list — the backend optimistically inserts the file records
      // so they show up immediately in the correct folder
      const r = await filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' });
      setFiles(r.data?.data || []);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload files');
    } finally {
      e.target.value = null;
    }
  }

  async function handleRenameFile() {
    if (!renameFileName.trim() || !renameFileTarget) return;
    try {
      await filesApi.rename(workspaceId, renameFileTarget.id, renameFileName);
      
      // Optimistic UI update
      setFiles(prev => prev.map(f => f.id === renameFileTarget.id ? { ...f, file_name: renameFileName } : f));
      
      setRenameFileTarget(null); setRenameFileName('');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to rename file');
    }
  }

  async function handleDownloadFile(file) {
    setDownloading(file.id);
    try {
      await filesApi.download(workspaceId, file.id, file.file_name);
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

    setDownloading(file.id); // reuse downloading spinner/state for loading
    try {
      const blob = await filesApi.getFileBlob(workspaceId, file.id);
      const url = window.URL.createObjectURL(blob);
      
      const isText = ['.txt', '.md', '.csv', '.json', '.js', '.jsx', '.ts', '.tsx', '.py', '.html', '.css', '.go'].includes(ext);
      const isMediaOrPdf = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.mp4', '.webm', '.ogg', '.mp3', '.wav', '.pdf'].includes(ext);
      
      if (isText || isMediaOrPdf) {
        if (isText) {
          const text = await blob.text();
          setViewFileTextContent(text);
        } else {
          setViewFileTextContent(null);
        }
        setViewFileBlobUrl(url);
        setViewingFile(file);
      } else {
        // For unknown files, open the Blob URL safely in a new tab (avoids exposing host paths)
        window.open(url, '_blank');
        // Do not revoke here immediately, otherwise the new tab won't be able to load it.
      }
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
    setViewFileBlobUrl(null);
    setViewFileTextContent(null);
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
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete file');
    }
  }

  async function handleBulkDelete() {
    if (selectedFiles.size === 0) return;
    if (!window.confirm(`Delete ${selectedFiles.size} selected files?`)) return;
    
    setFilesLoading(true);
    let successCount = 0;
    try {
      for (const fileId of selectedFiles) {
        await filesApi.delete(workspaceId, fileId);
        successCount++;
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete some files');
    } finally {
      setSelectedFiles(new Set());
      const r = await filesApi.getByWorkspace(workspaceId, { folderId: selectedFolder?.id || 'root' });
      setFiles(r.data?.data || []);
      setFilesLoading(false);
    }
  }

  function toggleFileSelection(fileId) {
    setSelectedFiles(prev => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  }

  function toggleAllSelection() {
    if (selectedFiles.size === files.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(files.map(f => f.id)));
    }
  }

  const tree = buildTree(folders);

  const cardStyle = {
    background: 'var(--bg-card)', border: '1px solid var(--border-default)',
    borderRadius: 14, overflow: 'hidden',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/workspaces" />

      {/* Modals and Drawers */}
      {aclItem && (
        <ACLDrawer workspaceId={workspaceId} item={aclItem.data} itemType={aclItem.type} members={members} onClose={() => setAclItem(null)} />
      )}
      
      {viewingFile && (
        <FileViewerModal 
          file={viewingFile} 
          blobUrl={viewFileBlobUrl} 
          textContent={viewFileTextContent} 
          onClose={handleCloseViewer} 
        />
      )}

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>

        {/* Back / breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24, fontSize: '0.875rem' }}>
          <span 
            onClick={() => setSelectedFolder(null)} 
            style={{ color: !selectedFolder ? 'var(--text-primary)' : 'var(--accent-blue)', cursor: 'pointer', fontWeight: !selectedFolder ? 600 : 400 }}
          >
            Root
          </span>
          {(() => {
            if (!selectedFolder) return null;
            // Build path back to root
            const path = [];
            let curr = selectedFolder;
            while (curr) {
              path.unshift(curr);
              curr = folders.find(f => f.id === curr.parent_folder_id);
            }
            return path.map(f => (
              <React.Fragment key={f.id}>
                <span style={{ color: 'var(--text-muted)' }}>/</span>
                <span 
                  onClick={() => setSelectedFolder(f)}
                  style={{ color: selectedFolder.id === f.id ? 'var(--text-primary)' : 'var(--accent-blue)', cursor: 'pointer', fontWeight: selectedFolder.id === f.id ? 600 : 400 }}
                >
                  {f.name}
                </span>
              </React.Fragment>
            ));
          })()}
        </div>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 2 }}>File Browser</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              {workspace?.name} — {folders.length} folders
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {selectedFiles.size > 0 && (
              <button
                className="btn btn-outline"
                style={{ width: 'auto', padding: '9px 16px', gap: 6, fontSize: '0.8125rem', color: '#ef4444', borderColor: '#ef4444' }}
                onClick={handleBulkDelete}
              >
                <TrashIcon /> Delete {selectedFiles.size}
              </button>
            )}
            <input 
              type="file" 
              multiple
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleUploadFile}
            />
            <button
              id="transfers-btn"
              className="btn btn-outline"
              style={{ width: 'auto', padding: '9px 16px', gap: 6, fontSize: '0.8125rem' }}
              onClick={() => navigate(`/workspaces/${workspaceId}/progress`)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Transfers
            </button>
            <button
              id="upload-file-btn"
              className="btn btn-outline"
              style={{ width: 'auto', padding: '9px 16px', gap: 6, fontSize: '0.8125rem' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon /> Upload
            </button>
            <button
              id="create-folder-btn"
              className="btn btn-primary"
              style={{ width: 'auto', padding: '9px 16px', gap: 6, fontSize: '0.8125rem' }}
              onClick={() => setShowCreate(true)}
            >
              <PlusIcon /> New Folder
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        {/* Create Folder Modal */}
        {showCreate && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          }} onClick={() => setShowCreate(false)}>
            <div onClick={e => e.stopPropagation()} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: 14, padding: 28, width: 360,
            }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>
                {selectedFolder ? `New folder in "${selectedFolder.name}"` : 'New root folder'}
              </h3>
              <input
                className="form-input"
                placeholder="Folder name"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
                autoFocus
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={() => setShowCreate(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={handleCreateFolder} disabled={creating}>
                  {creating ? 'Creating…' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rename Modal */}
        {renameTarget && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          }} onClick={() => setRenameTarget(null)}>
            <div onClick={e => e.stopPropagation()} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: 14, padding: 28, width: 360,
            }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Rename "{renameTarget.name}"</h3>
              <input
                className="form-input"
                placeholder="New name"
                value={renameName}
                onChange={e => setRenameName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleRenameFolder()}
                autoFocus
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={() => setRenameTarget(null)}>Cancel</button>
                <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={handleRenameFolder}>Rename</button>
              </div>
            </div>
          </div>
        )}

        {/* Rename File Modal */}
        {renameFileTarget && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          }} onClick={() => setRenameFileTarget(null)}>
            <div onClick={e => e.stopPropagation()} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: 14, padding: 28, width: 360,
            }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Rename "{renameFileTarget.file_name}"</h3>
              <input
                className="form-input"
                placeholder="New name"
                value={renameFileName}
                onChange={e => setRenameFileName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleRenameFile()}
                autoFocus
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={() => setRenameFileTarget(null)}>Cancel</button>
                <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }} onClick={handleRenameFile}>Rename</button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 48 }}>Loading…</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Main Content Area */}
            <div style={{ ...cardStyle, flex: 1, height: 'calc(100vh - 220px)', overflowY: 'auto' }}>
              
              {/* Folder header bar */}
              {selectedFolder && (
                <div style={{
                  padding: '14px 20px', borderBottom: '1px solid var(--border-default)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  flexShrink: 0,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: '#94A3B8' }}><FolderIcon open /></span>
                    <span style={{ fontWeight: 700 }}>{selectedFolder.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>· {files.length} files</span>
                  </div>
                  {isOwner && (
                    <button
                      id={`acl-btn-${selectedFolder.id}`}
                      onClick={() => setAclItem({ data: selectedFolder, type: 'folder' })}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)',
                        color: 'var(--accent-blue)', borderRadius: 7, padding: '5px 10px',
                        fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      <ShieldIcon /> Manage Access
                    </button>
                  )}
                </div>
              )}

              {/* Folders & Files Table */}
              {files.length === 0 && folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
                  <div style={{ marginBottom: 16 }}>
                    <FolderIcon />
                  </div>
                  <div>This folder is empty.</div>
                  <div style={{ fontSize: '0.8rem', marginTop: 8 }}>Create a sub-folder or upload files here.</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th style={{ width: 40, padding: '12px 16px' }}>
                        <input type="checkbox" checked={files.length > 0 && selectedFiles.size === files.length} onChange={toggleAllSelection} />
                      </th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, width: '45%' }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Size</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Modified</th>
                      <th style={{ textAlign: 'right', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Nested Folders */}
                    {folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).map(f => (
                      <tr 
                        key={`folder-${f.id}`}
                        onClick={() => setSelectedFolder(f)}
                        style={{ borderBottom: '1px solid var(--border-default)', transition: 'background 0.2s', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-surface)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '12px 16px' }}></td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ color: 'var(--accent-blue)', display: 'flex' }}><FolderIcon /></div>
                            <span style={{ fontWeight: 500 }}>{f.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>—</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>—</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                            <button onClick={(e) => { e.stopPropagation(); setRenameTarget(f); setRenameName(f.name); }} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Rename Folder">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteFolder(f); }} style={{ ...iconBtn, color: '#ef4444' }} title="Delete Folder">
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {/* Files */}
                    {files.map(f => (
                      <tr key={f.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '11px 16px' }}>
                          <input type="checkbox" checked={selectedFiles.has(f.id)} onChange={() => toggleFileSelection(f.id)} />
                        </td>
                        <td style={{ padding: '11px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: '#60a5fa' }}><FileIcon /></span>
                            <span style={{ fontWeight: 500, fontSize: '0.8125rem' }}>{f.file_name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatBytes(f.file_size)}</td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(f.last_modified_at || f.created_at).toLocaleString()}
                        </td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            {isOwner && (
                              <button
                                onClick={() => setAclItem({ data: f, type: 'file' })}
                                style={{ ...iconBtn, color: 'var(--accent-blue)' }}
                                title="Share"
                              >
                                <ShieldIcon />
                              </button>
                            )}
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
                            <button 
                              onClick={() => { setRenameFileTarget(f); setRenameFileName(f.file_name); }} 
                              style={{ ...iconBtn, color: 'var(--text-muted)' }}
                              title="Rename"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                            </button>
                            <button 
                              onClick={() => handleDeleteFile(f)} 
                              style={{ ...iconBtn, color: '#ef4444' }}
                              title="Delete"
                            >
                              <TrashIcon />
                            </button>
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

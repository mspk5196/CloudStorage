import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Sidebar } from './DashboardPage.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';
import { membersApi, aclApi } from '../api/members.js';
import FolderPickerModal from '../components/FolderPickerModal.jsx';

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
        {isSelected && (
          <span style={{ display: 'flex', gap: 2 }} onClick={e => e.stopPropagation()}>
            {(isOwner || node.accessLevel === 'WRITE' || node.accessLevel === 'FULL') && (
              <button onClick={() => onRename(node)} title="Rename" style={iconBtn}><EditIcon /></button>
            )}
            {(isOwner || node.accessLevel === 'FULL') && (
              <button onClick={() => onDelete(node)} title="Delete" style={{ ...iconBtn, color: '#ef4444' }}><TrashIcon /></button>
            )}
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
function ACLDrawer({ workspaceId, item, itemType, onClose, currentUserEmail }) {
  const [entries, setEntries]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [addEmail, setAddEmail]   = useState('');
  const [addLevel, setAddLevel]   = useState('READ');
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [copied, setCopied]       = useState(false);

  // Link Sharing State — loaded from backend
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
        // Update link info from backend (source of truth)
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
      // Update linkShareId if it was just created
      if (r.data?.linkShareId && !linkShareId) {
        setLinkShareId(r.data.linkShareId);
        item.link_share_id = r.data.linkShareId;
      }
      // Refresh entries
      const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
      const updated = await getFn(workspaceId, item.id);
      setEntries(updated.data?.data || []);
      setAddEmail('');
      setSuccess(`Access granted and notification email sent to ${addEmail}`);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to share');
    } finally { setSaving(false); }
  }

  async function handleRevokeById(aclId) {
    try {
      const revokeFn = itemType === 'folder' ? aclApi.revokeFolder : aclApi.revokeFile;
      await revokeFn(workspaceId, item.id, aclId);
      setEntries(p => p.filter(e => e.id !== aclId));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to revoke');
    }
  }

  async function handleUpdateLevel(aclId, newLevel) {
    try {
      const updateFn = itemType === 'folder' ? aclApi.updateFolderEntry : aclApi.updateFileEntry;
      await updateFn(workspaceId, item.id, aclId, newLevel);
      setEntries(p => p.map(x => x.id === aclId ? { ...x, access_level: newLevel } : x));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update');
    }
  }

  async function handleLinkUpdate(newEnabled, newLevel) {
    setLinkSaving(true); setError('');
    try {
      const r = itemType === 'folder'
        ? await aclApi.setFolderLinkSharing(workspaceId, item.id, newEnabled, newLevel)
        : await aclApi.setFileLinkSharing(workspaceId, item.id, newEnabled, newLevel);
      setLinkEnabled(newEnabled);
      setLinkLevel(newLevel);
      if (r.data?.linkShareId) {
        setLinkShareId(r.data.linkShareId);
        item.link_share_id = r.data.linkShareId;
      }
      item.link_enabled = newEnabled;
      item.link_access_level = newLevel;
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update link sharing');
    } finally { setLinkSaving(false); }
  }

  const copyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const levelColor   = { READ: '#60a5fa', WRITE: '#f59e0b', FULL: '#10b981' };
  const levelLabel   = { READ: 'Viewer', WRITE: 'Editor', FULL: 'Full Access' };
  const levelBg      = { READ: 'rgba(96,165,250,0.1)', WRITE: 'rgba(245,158,11,0.1)', FULL: 'rgba(16,185,129,0.1)' };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
          zIndex: 49, backdropFilter: 'blur(2px)',
        }}
      />

      {/* Drawer panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 420,
        background: 'var(--bg-secondary)',
        borderLeft: '1px solid var(--border-default)',
        display: 'flex', flexDirection: 'column', zIndex: 50,
        boxShadow: '-12px 0 48px rgba(0,0,0,0.5)',
        animation: 'aclSlideIn 0.25s cubic-bezier(0.16,1,0.3,1)',
      }}>
        <style>{`
          @keyframes aclSlideIn {
            from { transform: translateX(100%); opacity: 0; }
            to   { transform: translateX(0);    opacity: 1; }
          }
          .acl-entry:hover { background: rgba(255,255,255,0.05) !important; }
          .acl-lvl-select {
            background: transparent; border: none; outline: none;
            font-family: inherit; cursor: pointer;
            font-size: 0.75rem; font-weight: 700; padding: 4px 8px;
            border-radius: 6px;
          }
          .acl-lvl-select option { background: #0D1526; color: #F1F5F9; }
          .acl-gen-select {
            background: transparent; border: none; outline: none;
            font-family: inherit; cursor: pointer; font-size: 0.875rem;
            font-weight: 700; color: var(--text-primary); padding: 0;
          }
          .acl-gen-select:disabled { opacity: 0.7; cursor: default; }
          .acl-gen-select option { background: #0D1526; color: #F1F5F9; }
          .acl-copy-btn:hover:not(:disabled) { border-color: var(--accent-blue) !important; color: var(--accent-blue) !important; }
        `}</style>

        {/* ── Header ── */}
        <div style={{
          padding: '20px 20px 18px',
          borderBottom: '1px solid var(--border-default)',
          flexShrink: 0,
          background: 'linear-gradient(180deg, rgba(59,130,246,0.04) 0%, transparent 100%)',
        }}>
          {/* Title row */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 16 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
                {itemType === 'folder' ? 'Folder sharing' : 'File sharing'}
              </div>
              <div style={{
                fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text-primary)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {itemType === 'folder' ? item.name : item.file_name}
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                ...iconBtn, flexShrink: 0, width: 32, height: 32, borderRadius: 8,
                color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--border-default)',
              }}
            >
              <CloseIcon />
            </button>
          </div>

          {/* Add-people row */}
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="email"
              placeholder="Add people by email…"
              value={addEmail}
              onChange={e => { setAddEmail(e.target.value); setError(''); setSuccess(''); }}
              onKeyDown={e => e.key === 'Enter' && handleShare()}
              className="form-input"
              style={{ flex: 1, fontSize: '0.875rem', padding: '9px 12px' }}
            />
            <select
              value={addLevel}
              onChange={e => setAddLevel(e.target.value)}
              className="form-input"
              style={{ width: 90, fontSize: '0.8rem', padding: '9px 6px', flexShrink: 0 }}
            >
              <option value="READ">Viewer</option>
              <option value="WRITE">Editor</option>
            </select>
            <button
              onClick={handleShare}
              disabled={saving || !addEmail}
              style={{
                flexShrink: 0, padding: '9px 16px',
                background: 'var(--gradient-brand)', color: 'white',
                border: 'none', borderRadius: 10, fontSize: '0.8125rem',
                fontWeight: 700, cursor: saving || !addEmail ? 'not-allowed' : 'pointer',
                opacity: saving || !addEmail ? 0.6 : 1,
                transition: 'opacity 0.15s, box-shadow 0.15s',
                boxShadow: saving || !addEmail ? 'none' : '0 4px 12px rgba(59,130,246,0.35)',
              }}
            >
              {saving ? '…' : 'Share'}
            </button>
          </div>

          {/* Feedback */}
          {error   && (
            <div style={{
              marginTop: 8, padding: '8px 12px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8, color: '#fca5a5', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}
          {success && (
            <div style={{
              marginTop: 8, padding: '8px 12px',
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
              borderRadius: 8, color: '#6ee7b7', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              {success}
            </div>
          )}
        </div>

        {/* ── People with access ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px 8px' }}>
          <div style={{
            fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10,
          }}>
            People with access
          </div>

          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: '0.8rem', padding: '12px 0' }}>
              <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.15)', borderTopColor: 'var(--accent-blue)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }}/>
              Loading…
            </div>
          ) : entries.length === 0 ? (
            <div style={{
              padding: '20px 16px', textAlign: 'center',
              background: 'rgba(255,255,255,0.02)', borderRadius: 10,
              border: '1px dashed var(--border-default)',
            }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', lineHeight: 1.5 }}>
                Only you have access.<br/>
                <span style={{ color: 'var(--text-accent)', fontSize: '0.75rem' }}>Share with someone using the input above.</span>
              </div>
            </div>
          ) : entries.map(e => (
            <div
              key={e.id}
              className="acl-entry"
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', background: 'rgba(255,255,255,0.025)',
                borderRadius: 10, marginBottom: 6,
                border: '1px solid var(--border-default)',
                transition: 'background 0.15s',
              }}
            >
              {/* Avatar */}
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                background: 'var(--gradient-brand)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.875rem', fontWeight: 800, color: 'white',
                boxShadow: '0 2px 8px rgba(59,130,246,0.3)',
              }}>
                {(e.email || e.auth_user_id || 'U')[0].toUpperCase()}
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '0.8125rem', fontWeight: 600,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  color: 'var(--text-primary)',
                }}>
                  {e.email || e.auth_user_id}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 1 }}>
                  {e.email && e.auth_user_id !== e.email ? '✓ MSPK account' : '✉ Invited by email'}
                </div>
              </div>

              {/* Access level badge-select */}
              <select
                value={e.access_level}
                onChange={ev => handleUpdateLevel(e.id, ev.target.value)}
                className="acl-lvl-select"
                style={{
                  color: levelColor[e.access_level] || '#9ca3af',
                  background: levelBg[e.access_level] || 'rgba(156,163,175,0.1)',
                }}
              >
                <option value="READ">Viewer</option>
                <option value="WRITE">Editor</option>
                {itemType === 'folder' && <option value="FULL">Full</option>}
              </select>

              {/* Revoke */}
              <button
                onClick={() => handleRevokeById(e.id)}
                title="Remove access"
                style={{
                  ...iconBtn, flexShrink: 0, width: 28, height: 28, borderRadius: 6,
                  color: '#ef4444', background: 'rgba(239,68,68,0.06)',
                  border: '1px solid rgba(239,68,68,0.15)', padding: 0,
                }}
              >
                <TrashIcon />
              </button>
            </div>
          ))}
        </div>

        {/* ── General Access ── */}
        <div style={{
          padding: '16px 16px 20px',
          borderTop: '1px solid var(--border-default)',
          background: 'rgba(0,0,0,0.18)',
          flexShrink: 0,
        }}>
          <div style={{
            fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 14,
          }}>
            General Access
          </div>

          {/* Access mode row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            {/* Icon */}
            <div style={{
              width: 44, height: 44, borderRadius: 12, flexShrink: 0,
              background: linkEnabled ? 'rgba(16,185,129,0.12)' : 'rgba(100,116,139,0.12)',
              border: `1px solid ${linkEnabled ? 'rgba(16,185,129,0.25)' : 'rgba(100,116,139,0.2)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: linkEnabled ? '#10b981' : '#64748b',
              transition: 'all 0.25s',
            }}>
              {linkEnabled ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              )}
            </div>

            {/* Controls */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <select
                value={linkEnabled ? 'ANYONE' : 'RESTRICTED'}
                onChange={e => handleLinkUpdate(e.target.value === 'ANYONE', linkLevel)}
                disabled={linkSaving}
                className="acl-gen-select"
              >
                <option value="RESTRICTED">Restricted</option>
                <option value="ANYONE">Anyone with the link</option>
              </select>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.4 }}>
                {linkEnabled
                  ? 'Anyone on the internet with the link can access'
                  : 'Only people with access can open with the link'}
              </div>
              {linkEnabled && (
                <div style={{ marginTop: 6 }}>
                  <select
                    value={linkLevel}
                    onChange={e => handleLinkUpdate(true, e.target.value)}
                    disabled={linkSaving}
                    style={{
                      background: 'transparent', border: 'none', outline: 'none',
                      color: levelColor[linkLevel] || 'var(--text-accent)',
                      fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', padding: 0,
                      fontFamily: 'inherit',
                    }}
                  >
                    <option value="READ">Viewer</option>
                    <option value="WRITE">Editor</option>
                  </select>
                </div>
              )}
            </div>

            {/* Saving spinner */}
            {linkSaving && (
              <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.15)', borderTopColor: 'var(--accent-blue)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', flexShrink: 0 }}/>
            )}
          </div>

          {/* Copy link button */}
          <button
            onClick={copyLink}
            disabled={!shareUrl}
            className="acl-copy-btn"
            style={{
              width: '100%', padding: '10px 16px',
              background: copied ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${copied ? 'rgba(16,185,129,0.4)' : 'var(--border-default)'}`,
              color: copied ? '#10b981' : 'var(--text-secondary)',
              borderRadius: 10, fontSize: '0.8125rem', fontWeight: 600,
              cursor: shareUrl ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.2s', opacity: shareUrl ? 1 : 0.45,
            }}
          >
            {copied ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                Link copied!
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                Copy link
              </>
            )}
          </button>
          {!shareUrl && (
            <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 6 }}>
              Share with someone above to generate a link
            </div>
          )}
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

  // Search state
  const [searchQuery, setSearchQuery]   = useState('');
  const [searchResults, setSearchResults] = useState(null); // null = not searching
  const searchTimerRef = useRef(null);

  // Folder picker modal state (Move / Copy)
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

  // Debounced search — runs 300ms after typing stops; clears when query is emptied.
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
      await filesApi.download(workspaceId, file.id, file.file_name, file.file_extension);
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
    const deletableFiles = files.filter(f => isOwner || f.accessLevel === 'FULL');
    if (selectedFiles.size === deletableFiles.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(deletableFiles.map(f => f.id)));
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
        <ACLDrawer workspaceId={workspaceId} item={aclItem.data} itemType={aclItem.type} currentUserEmail={user?.email} onClose={() => setAclItem(null)} />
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
              id="trash-btn"
              className="btn btn-outline"
              style={{ width: 'auto', padding: '9px 16px', gap: 6, fontSize: '0.8125rem' }}
              onClick={() => navigate(`/workspaces/${workspaceId}/trash`)}
            >
              <TrashIcon /> Trash
            </button>
            <input
              type="search"
              placeholder="Search files…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ width: 220, padding: '9px 14px', fontSize: '0.8125rem' }}
            />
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
                </div>
              )}

              {/* Search results override the folder listing */}
              {searchResults !== null ? (
                <div>
                  <div style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-default)' }}>
                    {searchResults.length} result(s) for "{searchQuery.trim()}"
                    <button onClick={() => { setSearchQuery(''); setSearchResults(null); }}
                      style={{ marginLeft: 12, background: 'transparent', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', fontSize: '0.8rem' }}>
                      Clear
                    </button>
                  </div>
                  {searchResults.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>No files match your search.</div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                      <tbody>
                        {searchResults.map(f => (
                          <tr key={f.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '11px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ color: '#60a5fa' }}><FileIcon /></span>
                                <span style={{ fontWeight: 500, fontSize: '0.8125rem' }}>{f.file_name}</span>
                              </div>
                            </td>
                            <td style={{ padding: '11px 16px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{f.relative_path}</td>
                            <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatBytes(f.file_size)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ) : (
              /* Folders & Files Table */
              files.length === 0 && folders.filter(f => f.parent_folder_id === (selectedFolder?.id || null)).length === 0 ? (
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
                        <input
                          type="checkbox"
                          checked={
                            files.filter(f => isOwner || f.accessLevel === 'FULL').length > 0 &&
                            selectedFiles.size === files.filter(f => isOwner || f.accessLevel === 'FULL').length
                          }
                          onChange={toggleAllSelection}
                        />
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
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={(e) => { e.stopPropagation(); openMoveItem(f, 'folder'); }} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Move Folder">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={(e) => { e.stopPropagation(); openCopyItem(f, 'folder'); }} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Copy Folder">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={(e) => { e.stopPropagation(); setRenameTarget(f); setRenameName(f.name); }} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Rename Folder">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button onClick={(e) => { e.stopPropagation(); handleDeleteFolder(f); }} style={{ ...iconBtn, color: '#ef4444' }} title="Delete Folder">
                                <TrashIcon />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {/* Files */}
                    {files.map(f => (
                      <tr key={f.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '11px 16px' }}>
                          {(isOwner || f.accessLevel === 'FULL') && (
                            <input type="checkbox" checked={selectedFiles.has(f.id)} onChange={() => toggleFileSelection(f.id)} />
                          )}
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
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openMoveItem(f, 'file')} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Move File">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8L22 12L18 16"/><path d="M2 12H22"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'READ' || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button onClick={() => openCopyItem(f, 'file')} style={{ ...iconBtn, color: 'var(--text-muted)' }} title="Copy File">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'WRITE' || f.accessLevel === 'FULL') && (
                              <button 
                                onClick={() => { setRenameFileTarget(f); setRenameFileName(f.file_name); }} 
                                style={{ ...iconBtn, color: 'var(--text-muted)' }}
                                title="Rename"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                              </button>
                            )}
                            {(isOwner || f.accessLevel === 'FULL') && (
                              <button 
                                onClick={() => handleDeleteFile(f)} 
                                style={{ ...iconBtn, color: '#ef4444' }}
                                title="Delete"
                              >
                                <TrashIcon />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              )}
            </div>
          </div>
        )}

        {/* Folder Destination Picker Modal */}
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
      </main>
    </div>
  );
}

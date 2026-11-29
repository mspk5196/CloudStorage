import React, { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { aclApi } from '../api/members.js';
import FileViewerModal, { isViewableFile, getMimeTypeFromExt } from '../components/FileViewerModal.jsx';

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);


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

export default function SharedPage() {
  const [data, setData] = useState({ inbound: [], outbound: [] });
  const [activeTab, setActiveTab] = useState('inbound');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'file' | 'folder'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);
  const [aclItem, setAclItem] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);
  const [viewFileBlob, setViewFileBlob] = useState(null);
  const [viewFileBlobUrl, setViewFileBlobUrl] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    setLoading(true);
    api.get('/files/shared')
      .then(res => {
        const body = res.data || {};
        let inbound = [];
        let outbound = [];
        if (Array.isArray(body.inbound) || Array.isArray(body.outbound)) {
          inbound = Array.isArray(body.inbound) ? body.inbound.map(x => ({ ...x, item_type: x.item_type || 'file' })) : [];
          outbound = Array.isArray(body.outbound) ? body.outbound.map(x => ({ ...x, item_type: x.item_type || 'file' })) : [];
        } else if (Array.isArray(body.data)) {
          inbound = body.data.map(x => ({ ...x, item_type: x.item_type || 'file' }));
        }
        setData({ inbound, outbound });
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to load shared items.');
        setData({ inbound: [], outbound: [] });
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleDownloadFile(file) {
    setDownloading(file.id);
    try {
      let downloadName = file.file_name || 'download';
      if (file.file_extension) {
        const extStr = file.file_extension.replace(/^\./, '');
        if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
          downloadName = `${downloadName}.${extStr}`;
        }
      }
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download`, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', downloadName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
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

    if (!isViewableFile(file)) {
      alert("Preview is not available for this file format. Please download it to view on your device.");
      return;
    }
    
    setDownloading(file.id);
    try {
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download?inline=true`, { responseType: 'blob' });
      const mime = getMimeTypeFromExt(ext);
      const typedBlob = new Blob([res.data], { type: mime });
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

  const inboundItems = Array.isArray(data?.inbound) ? data.inbound : [];
  const outboundItems = Array.isArray(data?.outbound) ? data.outbound : [];
  const rawItems = activeTab === 'inbound' ? inboundItems : outboundItems;
  const items = rawItems.filter(item => {
    if (typeFilter !== 'all' && (item.item_type || 'file') !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const name = (item.item_type === 'folder' ? item.name : item.file_name) || '';
      const ws = item.workspace_name || '';
      const grp = item.shared_via_group || '';
      return name.toLowerCase().includes(q) || ws.toLowerCase().includes(q) || grp.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <AppLayout
      active="/shared"
      title="Shared Items"
      subtitle="Manage files and folders shared with you, or shared by you across workspaces"
    >
      {viewingFile && (
        <FileViewerModal
          file={viewingFile}
          blob={viewFileBlob}
          blobUrl={viewFileBlobUrl}
          onClose={handleCloseViewer}
          onDownload={handleDownloadFile}
        />
      )}

      {aclItem && (
        <ACLDrawer 
          workspaceId={aclItem.data.workspace_id} 
          item={aclItem.data} 
          itemType={aclItem.type} 
          currentUserEmail={user?.email} 
          onClose={() => setAclItem(null)} 
        />
      )}

      <div className="space-y-6">
        {/* Tabs + Search & Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <button 
              type="button"
              onClick={() => setActiveTab('inbound')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === 'inbound'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
              }`}
            >
              <span>Shared with me</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                activeTab === 'inbound' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {inboundItems.length}
              </span>
            </button>
            <button 
              type="button"
              onClick={() => setActiveTab('outbound')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                activeTab === 'outbound'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
              }`}
            >
              <span>Shared by me</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                activeTab === 'outbound' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}>
                {outboundItems.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              {['all', 'file', 'folder'].map(ft => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setTypeFilter(ft)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                    typeFilter === ft
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {ft === 'all' ? 'All' : ft + 's'}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search shared items…"
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 w-48 sm:w-56"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-slate-400">Loading shared items…</div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
              <ShieldIcon />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No shared items found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {activeTab === 'inbound'
                ? 'When another workspace member shares a file or folder with you, it will appear here.'
                : 'When you share files or folders with others, they will appear here.'}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-900/40 border-b border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-400 uppercase font-semibold tracking-wider">
                    <th className="py-3.5 px-6">Name</th>
                    <th className="py-3.5 px-6">Workspace</th>
                    <th className="py-3.5 px-6">Access</th>
                    {activeTab === 'inbound' && <th className="py-3.5 px-6">Size</th>}
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {items.map(f => (
                    <tr key={(f.item_type || 'file') + '_' + f.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            {f.item_type === 'folder' ? (
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                            ) : (
                              <FileIcon />
                            )}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white text-sm">
                              {f.item_type === 'folder' ? f.name : f.file_name}
                            </span>
                            {f.shared_via_group && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-500 border border-violet-500/20">
                                via {f.shared_via_group}
                              </span>
                            )}
                            {activeTab === 'outbound' && f.recipient_count > 0 && (
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Shared with {f.recipient_count} recipient{f.recipient_count !== 1 ? 's' : ''}
                                {Array.isArray(f.shared_with) && f.shared_with.length > 0 ? `: ${f.shared_with.slice(0, 2).join(', ')}${f.shared_with.length > 2 ? '…' : ''}` : ''}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500 dark:text-slate-400">
                        {f.workspace_name || '—'}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                          {f.access_level || 'READ'}
                        </span>
                      </td>
                      {activeTab === 'inbound' && (
                        <td className="py-4 px-6 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {f.item_type === 'file' ? formatBytes(f.file_size) : '—'}
                        </td>
                      )}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {activeTab === 'outbound' && (
                            <button
                              type="button"
                              onClick={() => setAclItem({ data: f, type: f.item_type || 'file' })}
                              className="p-2 rounded-xl text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                              title="Manage Access"
                            >
                              <ShieldIcon />
                            </button>
                          )}
                          {f.item_type === 'folder' ? (
                            <button 
                              type="button"
                              onClick={() => window.open(`/shared/folder/${f.link_share_id}`, '_blank')}
                              className="p-2 rounded-xl text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                              title="Open Folder"
                            >
                              <EyeIcon />
                            </button>
                          ) : (
                            <>
                              {isViewableFile(f) && (
                                <button 
                                  type="button"
                                  onClick={() => handleViewFile(f)} 
                                  disabled={downloading === f.id}
                                  className="p-2 rounded-xl text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer disabled:opacity-50"
                                  title="View File"
                                >
                                  <EyeIcon />
                                </button>
                              )}
                              <button 
                                type="button"
                                onClick={() => handleDownloadFile(f)} 
                                disabled={downloading === f.id}
                                className="p-2 rounded-xl text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer disabled:opacity-50"
                                title="Download File"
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
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

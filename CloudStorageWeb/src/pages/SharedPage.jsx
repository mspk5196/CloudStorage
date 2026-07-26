import React, { useState, useEffect } from 'react';
import { Sidebar } from './DashboardPage.jsx';
import api from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { aclApi } from '../api/members.js';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);
  const [aclItem, setAclItem] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    setLoading(true);
    api.get('/files/shared')
      .then(res => setData(res.data?.data || { inbound: [], outbound: [] }))
      .catch(err => setError(err.response?.data?.message || 'Failed to load shared items.'))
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
    
    setDownloading(file.id);
    try {
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download`, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to open file for viewing');
    } finally {
      setDownloading(null);
    }
  }

  const items = activeTab === 'inbound' ? data.inbound : data.outbound;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/shared" />

      {aclItem && (
        <ACLDrawer 
          workspaceId={aclItem.data.workspace_id} 
          item={aclItem.data} 
          itemType={aclItem.type} 
          currentUserEmail={user?.email} 
          onClose={() => setAclItem(null)} 
        />
      )}

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 2 }}>Shared Items</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Manage files and folders shared with you, or shared by you.
            </p>
          </div>
        </div>
        
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid var(--border-default)', marginBottom: 24 }}>
          <button 
            onClick={() => setActiveTab('inbound')}
            style={{ 
              background: 'none', border: 'none', padding: '0 0 12px 0', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 600,
              color: activeTab === 'inbound' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'inbound' ? '2px solid var(--text-primary)' : '2px solid transparent'
            }}
          >
            Shared with me
          </button>
          <button 
            onClick={() => setActiveTab('outbound')}
            style={{ 
              background: 'none', border: 'none', padding: '0 0 12px 0', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 600,
              color: activeTab === 'outbound' ? 'var(--text-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'outbound' ? '2px solid var(--text-primary)' : '2px solid transparent'
            }}
          >
            Shared by me
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 48 }}>Loading…</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 14, overflow: 'hidden' }}>
              {items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
                  <div style={{ marginBottom: 16 }}>
                    <ShieldIcon />
                  </div>
                  <div>No shared items found.</div>
                  <div style={{ fontSize: '0.8rem', marginTop: 8 }}>{activeTab === 'inbound' ? 'When someone shares an item with you, it will appear here.' : 'When you share an item, it will appear here.'}</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600, width: '40%' }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Workspace</th>
                      <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Access</th>
                      {activeTab === 'inbound' && <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Size</th>}
                      <th style={{ textAlign: 'right', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(f => (
                      <tr key={f.item_type + '_' + f.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '11px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {f.item_type === 'folder' ? (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#60a5fa' }}><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                            ) : (
                              <span style={{ color: '#60a5fa' }}><FileIcon /></span>
                            )}
                            <span style={{ fontWeight: 500, fontSize: '0.8125rem' }}>{f.item_type === 'folder' ? f.name : f.file_name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.workspace_name}</td>
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <span style={{ background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 600 }}>
                            {f.access_level || 'MIXED'}
                          </span>
                        </td>
                        {activeTab === 'inbound' && <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{f.item_type === 'file' ? formatBytes(f.file_size) : '--'}</td>}
                        <td style={{ padding: '11px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            {activeTab === 'outbound' && (
                              <button
                                onClick={() => setAclItem({ data: f, type: f.item_type })}
                                style={{ ...iconBtn, color: 'var(--accent-blue)' }}
                                title="Manage Access"
                              >
                                <ShieldIcon />
                              </button>
                            )}
                            {f.item_type === 'folder' ? (
                              <button 
                                onClick={() => window.open(`/shared/folder/${f.link_share_id}`, '_blank')}
                                style={{ ...iconBtn, color: 'var(--text-accent)' }}
                                title="Open Folder"
                              >
                                <EyeIcon />
                              </button>
                            ) : (
                              <>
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
                              </>
                            )}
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

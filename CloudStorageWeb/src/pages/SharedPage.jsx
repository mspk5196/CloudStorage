import React, { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { aclApi } from '../api/members.js';
import FileViewerModal, { isViewableFile, getMimeTypeFromExt } from '../components/FileViewerModal.jsx';
import {
  Card,
  Tabs,
  SegmentedToggle,
  SearchInput,
  DataTable,
  Button,
  IconButton,
  Input,
  Select,
  Avatar,
  StatusPill,
  EmptyState,
} from '../components/ui/index.js';

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);

const FileIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);
const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const ShieldIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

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

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40"
      />

      <div className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-surface border-l border-border-default flex flex-col z-50 shadow-card">
        {/* Header */}
        <div className="p-5 border-b border-border-default bg-subtle shrink-0">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-1">
                {itemType === 'folder' ? 'Folder sharing' : 'File sharing'}
              </div>
              <div className="font-semibold text-sm text-primary truncate">
                {itemType === 'folder' ? item.name : item.file_name}
              </div>
            </div>
            <IconButton label="Close sharing drawer" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </div>

          {/* Add-people row */}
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
              className="w-[100px] shrink-0"
            >
              <option value="READ">Viewer</option>
              <option value="WRITE">Editor</option>
            </Select>
            <Button
              onClick={handleShare}
              loading={saving}
              disabled={!addEmail}
              size="md"
              className="shrink-0"
            >
              {saving ? '…' : 'Share'}
            </Button>
          </div>

          {error && (
            <div className="mt-2 px-3 py-2 bg-pill-danger-bg border border-danger rounded-control text-pill-danger-text text-xs flex items-center gap-1.5 font-medium">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}
          {success && (
            <div className="mt-2 px-3 py-2 bg-pill-success-bg border border-success rounded-control text-pill-success-text text-xs flex items-center gap-1.5 font-medium">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              {success}
            </div>
          )}
        </div>

        {/* People with access */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">
            People with access
          </div>

          {loading ? (
            <div className="flex items-center gap-2 text-muted text-xs py-3">
              <span className="btn-spinner" />
              Loading…
            </div>
          ) : entries.length === 0 ? (
            <div className="p-5 text-center bg-subtle rounded-card border border-dashed border-border-default">
              <div className="text-muted text-xs leading-relaxed">
                Only you have access.<br/>
                <span className="text-accent-text text-[11px]">Share with someone using the input above.</span>
              </div>
            </div>
          ) : entries.map(e => (
            <div
              key={e.id}
              className="flex items-center gap-2.5 p-2.5 bg-surface hover:bg-surface-hover rounded-control border border-border-default ui-transition"
            >
              <Avatar name={e.email || e.auth_user_id || 'U'} size="md" />

              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold truncate text-primary">
                  {e.email || e.auth_user_id}
                </div>
                <div className="text-[11px] text-muted mt-0.5">
                  {e.email && e.auth_user_id !== e.email ? '✓ MSPK account' : '✉ Invited by email'}
                </div>
              </div>

              <Select
                value={e.access_level}
                onChange={ev => handleUpdateLevel(e.id, ev.target.value)}
                className="w-auto py-1 text-xs font-semibold"
              >
                <option value="READ">Viewer</option>
                <option value="WRITE">Editor</option>
                {itemType === 'folder' && <option value="FULL">Full</option>}
              </Select>

              <IconButton
                label="Remove access"
                size="sm"
                onClick={() => handleRevokeById(e.id)}
                className="text-pill-danger-text hover:bg-pill-danger-bg"
              >
                <TrashIcon />
              </IconButton>
            </div>
          ))}
        </div>

        {/* General Access */}
        <div className="p-4 border-t border-border-default bg-subtle shrink-0 space-y-3">
          <div className="text-[11px] font-semibold text-muted uppercase tracking-wider">
            General Access
          </div>

          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-control shrink-0 border flex items-center justify-center ui-transition ${
              linkEnabled
                ? 'bg-pill-success-bg border-success text-pill-success-text'
                : 'bg-pill-neutral-bg border-border-default text-pill-neutral-text'
            }`}>
              {linkEnabled ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <Select
                value={linkEnabled ? 'ANYONE' : 'RESTRICTED'}
                onChange={e => handleLinkUpdate(e.target.value === 'ANYONE', linkLevel)}
                disabled={linkSaving}
                className="py-1.5 text-xs font-semibold"
              >
                <option value="RESTRICTED">Restricted</option>
                <option value="ANYONE">Anyone with the link</option>
              </Select>
              <div className="text-[11px] text-muted leading-snug">
                {linkEnabled
                  ? 'Anyone on the internet with the link can access'
                  : 'Only people with access can open with the link'}
              </div>
              {linkEnabled && (
                <Select
                  value={linkLevel}
                  onChange={e => handleLinkUpdate(true, e.target.value)}
                  disabled={linkSaving}
                  className="w-auto py-1 text-xs font-semibold"
                >
                  <option value="READ">Viewer</option>
                  <option value="WRITE">Editor</option>
                </Select>
              )}
            </div>

            {linkSaving && <span className="btn-spinner shrink-0" />}
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={copyLink}
            disabled={!shareUrl}
            className={`w-full ${copied ? 'border-success text-pill-success-text bg-pill-success-bg' : ''}`}
          >
            {copied ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                Link copied!
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                Copy link
              </>
            )}
          </Button>
          {!shareUrl && (
            <div className="text-center text-[11px] text-muted">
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

  const tableColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (f) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
            {f.item_type === 'folder' ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
            ) : (
              <FileIcon />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-primary text-sm">
                {f.item_type === 'folder' ? f.name : f.file_name}
              </span>
              {f.shared_via_group && (
                <StatusPill variant="info">via {f.shared_via_group}</StatusPill>
              )}
            </div>
            {activeTab === 'outbound' && f.recipient_count > 0 && (
              <div className="text-[11px] text-muted mt-0.5">
                Shared with {f.recipient_count} recipient{f.recipient_count !== 1 ? 's' : ''}
                {Array.isArray(f.shared_with) && f.shared_with.length > 0 ? `: ${f.shared_with.slice(0, 2).join(', ')}${f.shared_with.length > 2 ? '…' : ''}` : ''}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'workspace_name',
      label: 'Workspace',
      render: (f) => <span className="text-xs text-secondary">{f.workspace_name || '—'}</span>,
    },
    {
      key: 'access_level',
      label: 'Access',
      render: (f) => <StatusPill variant="info">{f.access_level || 'READ'}</StatusPill>,
    },
    ...(activeTab === 'inbound'
      ? [{
          key: 'file_size',
          label: 'Size',
          render: (f) => (
            <span className="text-xs text-secondary font-mono">
              {f.item_type === 'file' ? formatBytes(f.file_size) : '—'}
            </span>
          ),
        }]
      : []),
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (f) => (
        <div className="flex items-center justify-end gap-1.5">
          {activeTab === 'outbound' && (
            <IconButton
              label="Manage Access"
              size="sm"
              onClick={() => setAclItem({ data: f, type: f.item_type || 'file' })}
            >
              <ShieldIcon />
            </IconButton>
          )}
          {f.item_type === 'folder' ? (
            <IconButton
              label="Open Folder"
              size="sm"
              onClick={() => window.open(`/shared/folder/${f.link_share_id}`, '_blank')}
            >
              <EyeIcon />
            </IconButton>
          ) : (
            <>
              {isViewableFile(f) && (
                <IconButton
                  label="View File"
                  size="sm"
                  disabled={downloading === f.id}
                  onClick={() => handleViewFile(f)}
                >
                  <EyeIcon />
                </IconButton>
              )}
              <IconButton
                label="Download File"
                size="sm"
                disabled={downloading === f.id}
                onClick={() => handleDownloadFile(f)}
              >
                <DownloadIcon />
              </IconButton>
            </>
          )}
        </div>
      ),
    },
  ];

  const rowsWithId = items.map(f => ({ ...f, _rowId: (f.item_type || 'file') + '_' + f.id }));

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            items={[
              { value: 'inbound', label: 'Shared with me', count: inboundItems.length },
              { value: 'outbound', label: 'Shared by me', count: outboundItems.length },
            ]}
          />

          <div className="flex items-center gap-2.5 flex-wrap">
            <SegmentedToggle
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'file', label: 'Files' },
                { value: 'folder', label: 'Folders' },
              ]}
            />
            <SearchInput
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search shared items…"
              className="w-48 sm:w-56"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-sm font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-muted text-sm">Loading shared items…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShieldIcon />}
            title="No shared items found"
            description={
              activeTab === 'inbound'
                ? 'When another workspace member shares a file or folder with you, it will appear here.'
                : 'When you share files or folders with others, they will appear here.'
            }
          />
        ) : (
          <Card padding="none">
            <DataTable columns={tableColumns} data={rowsWithId} rowKey="_rowId" />
          </Card>
        )}
      </div>
    </AppLayout>
  );
}

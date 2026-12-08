import React, { useState, useEffect, useMemo } from 'react';
import { aclApi } from '../api/members.js';
import {
  Modal,
  Card,
  Button,
  IconButton,
  Input,
  Select,
  Avatar,
  Badge,
  EmptyState,
  Skeleton,
  Tooltip,
  Toast,
  ToastContainer,
} from './ui/index.js';

function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024;
  const s = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

const FolderIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);

const FileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
  </svg>
);

const LockIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const GlobeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path d="M2 12h20" />
  </svg>
);

const LinkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

const UsersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export default function ShareAccessModal({
  open = true,
  workspaceId,
  item,
  itemType,
  members = [],
  onClose,
  currentUserEmail,
}) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addEmail, setAddEmail] = useState('');
  const [addLevel, setAddLevel] = useState('READ');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [linkEnabled, setLinkEnabled] = useState(!!item?.link_enabled);
  const [linkLevel, setLinkLevel] = useState(item?.link_access_level || 'READ');
  const [linkShareId, setLinkShareId] = useState(item?.link_share_id || null);
  const [linkSaving, setLinkSaving] = useState(false);

  const shareUrl = linkShareId
    ? `${window.location.origin}/shared/${itemType === 'folder' ? 'folder' : 'file'}/${linkShareId}`
    : null;

  useEffect(() => {
    if (!item?.id) return;
    setLoading(true);
    setError('');
    const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
    getFn(workspaceId, item.id)
      .then((r) => {
        setEntries(r.data?.data || []);
        const linkInfo = r.data?.linkInfo || {};
        if (linkInfo.link_share_id) setLinkShareId(linkInfo.link_share_id);
        if (linkInfo.link_access_level) setLinkLevel(linkInfo.link_access_level);
        setLinkEnabled(!!linkInfo.link_enabled);
      })
      .catch((err) => {
        setEntries([]);
        setError(err.response?.data?.message || 'Failed to load sharing permissions.');
      })
      .finally(() => setLoading(false));
  }, [item?.id, workspaceId, itemType]);

  const memberSuggestions = useMemo(() => {
    const q = addEmail.trim().toLowerCase();
    if (!q) return [];
    const existingEmails = new Set(
      entries.map((e) => (e.email || e.grantee_email || '').toLowerCase())
    );
    return (members || [])
      .filter((m) => {
        const email = (m.email || '').toLowerCase();
        const name = (m.name || m.username || '').toLowerCase();
        if (!email || existingEmails.has(email)) return false;
        return email.includes(q) || name.includes(q);
      })
      .slice(0, 5);
  }, [addEmail, members, entries]);

  async function handleShare() {
    if (!addEmail || !addEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const shareFn = itemType === 'folder' ? aclApi.shareFolder : aclApi.shareFile;
      const r = await shareFn(workspaceId, item.id, addEmail.trim(), addLevel);
      if (r.data?.linkShareId && !linkShareId) {
        setLinkShareId(r.data.linkShareId);
        item.link_share_id = r.data.linkShareId;
      }
      const getFn = itemType === 'folder' ? aclApi.getForFolder : aclApi.getForFile;
      const res = await getFn(workspaceId, item.id);
      setEntries(res.data?.data || []);
      setSuccess(`Shared with ${addEmail.trim()}`);
      setAddEmail('');
      setShowSuggestions(false);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to share');
    } finally {
      setSaving(false);
    }
  }

  async function handleRevokeById(aclId) {
    setError('');
    try {
      const revokeFn = itemType === 'folder' ? aclApi.revokeFolder : aclApi.revokeFile;
      await revokeFn(workspaceId, item.id, aclId);
      setEntries((prev) => prev.filter((e) => e.id !== aclId));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to revoke access');
    }
  }

  async function handleUpdateLevel(entry, newLevel) {
    setError('');
    try {
      const updateFn = itemType === 'folder' ? aclApi.updateFolderEntry : aclApi.updateFileEntry;
      await updateFn(workspaceId, item.id, entry.id, newLevel);
      setEntries((prev) =>
        prev.map((e) => (e.id === entry.id ? { ...e, access_level: newLevel } : e))
      );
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
    let urlToCopy = shareUrl;
    if (!urlToCopy) {
      setLinkSaving(true);
      setError('');
      try {
        const res = await aclApi.updateLinkAccess(workspaceId, itemType, item.id, true, linkLevel);
        setLinkEnabled(true);
        if (res.data?.linkShareId) {
          setLinkShareId(res.data.linkShareId);
          item.link_share_id = res.data.linkShareId;
          item.link_enabled = true;
          urlToCopy = `${window.location.origin}/shared/${itemType === 'folder' ? 'folder' : 'file'}/${res.data.linkShareId}`;
        }
      } catch (e) {
        setError(e.response?.data?.message || e.message || 'Failed to generate share link');
        setLinkSaving(false);
        return;
      } finally {
        setLinkSaving(false);
      }
    }
    if (!urlToCopy) return;
    await navigator.clipboard.writeText(urlToCopy);
    setCopied(true);
    setToastMsg('Share link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
    setTimeout(() => setToastMsg(''), 2800);
  };

  if (!item) return null;

  const itemName = itemType === 'folder' ? item.name : item.file_name;
  const metaLine = itemType === 'folder' ? 'Folder' : `File · ${formatBytes(item.file_size)}`;
  const ownerEntry = (members || []).find(
    (m) => m.role === 'OWNER' || (currentUserEmail && m.email === currentUserEmail)
  );
  const ownerDisplayEmail = ownerEntry?.email || currentUserEmail || 'Workspace Owner';
  const ownerDisplayName = ownerEntry?.name || ownerEntry?.username || ownerDisplayEmail.split('@')[0];

  const copyBtn = (
    <Button
      type="button"
      variant="secondary"
      size="md"
      onClick={copyLink}
      loading={linkSaving}
      className={`w-full justify-center ${copied ? 'bg-pill-success-bg text-pill-success-text border-success' : ''}`}
    >
      {copied ? <CheckIcon /> : <LinkIcon />}
      <span>{copied ? 'Copied' : 'Copy link'}</span>
    </Button>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="md"
        icon={itemType === 'folder' ? <FolderIcon /> : <FileIcon />}
        title={`Share "${itemName}"`}
        subtitle={metaLine}
        footer={
          <div className="w-full flex items-center justify-between gap-3 flex-wrap">
            <span className="text-[0.8125rem] text-muted">
              {saving || linkSaving ? 'Saving changes…' : 'Changes are saved automatically'}
            </span>
            <Button type="button" size="md" onClick={onClose}>
              Done
            </Button>
          </div>
        }
      >
        <div className="space-y-5 min-w-0">
          {/* Invite Row */}
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
              <div className="relative flex-1 min-w-[12rem] w-full">
                <Input
                  type="email"
                  placeholder="Search people or enter email…"
                  value={addEmail}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  onChange={(e) => {
                    setAddEmail(e.target.value);
                    setShowSuggestions(true);
                    setError('');
                    setSuccess('');
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleShare()}
                />
                {showSuggestions && memberSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover py-1 max-h-48 overflow-y-auto">
                    {memberSuggestions.map((m) => (
                      <button
                        key={m.id || m.email}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setAddEmail(m.email);
                          setShowSuggestions(false);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-row-hover bg-transparent border-none cursor-pointer ui-transition"
                      >
                        <Avatar name={m.name || m.email} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[0.875rem] font-medium text-primary truncate">
                            {m.name || m.username || m.email}
                          </div>
                          <div className="text-[0.75rem] text-muted truncate">{m.email}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <Select
                  value={addLevel}
                  onChange={(e) => setAddLevel(e.target.value)}
                  className="flex-1 sm:w-28"
                >
                  <option value="READ">Viewer</option>
                  <option value="WRITE">Editor</option>
                </Select>
                <Button
                  type="button"
                  onClick={handleShare}
                  loading={saving}
                  disabled={!addEmail.trim()}
                  className="shrink-0"
                >
                  {saving ? 'Inviting…' : 'Invite'}
                </Button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-[0.8125rem] text-pill-danger-text font-medium">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-control bg-pill-success-bg border border-success text-[0.8125rem] text-pill-success-text font-medium">
                {success}
              </div>
            )}
          </div>

          {/* People with access */}
          <div className="space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
                People with access
              </span>
              {itemType === 'folder' && item.parent_folder_id && (
                <span className="text-[0.75rem] text-muted">Inherited from parent</span>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-0.5">
              {/* Pinned Owner Row */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-control bg-subtle border border-border-default min-w-0">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Avatar name={ownerDisplayName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.875rem] font-semibold text-primary truncate">
                      {ownerDisplayName}
                    </div>
                    <div className="text-[0.75rem] text-muted truncate">{ownerDisplayEmail}</div>
                  </div>
                </div>
                <Badge variant="neutral" className="shrink-0">Owner</Badge>
              </div>

              {loading ? (
                <div className="space-y-2 pt-1">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : entries.length === 0 ? (
                <div className="max-h-[120px] py-4 px-4 rounded-control border border-dashed border-border-default bg-subtle/50 flex flex-col items-center justify-center text-center gap-1">
                  <div className="text-[0.875rem] font-semibold text-primary">
                    Only workspace members have access
                  </div>
                  <p className="text-[0.8125rem] text-muted m-0 max-w-sm leading-snug">
                    Invite people above to grant item-level access.
                  </p>
                </div>
              ) : (
                entries.map((e) => {
                  const isGroup = !!(e.group_id || e.is_group);
                  const displayEmail = e.email || e.grantee_email || e.auth_user_id || 'User';
                  const displayName = e.name || e.group_name || displayEmail.split('@')[0];
                  return (
                    <div
                      key={e.id}
                      className="group flex items-center justify-between gap-3 p-2.5 rounded-control bg-surface hover:bg-row-hover border border-border-default min-w-0 ui-transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {isGroup ? (
                          <div className="w-8 h-8 rounded-full bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                            <UsersIcon />
                          </div>
                        ) : (
                          <Avatar name={displayName} size="sm" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[0.875rem] font-semibold text-primary truncate" title={displayName}>
                            {displayName}
                          </div>
                          <div className="text-[0.75rem] text-muted truncate" title={displayEmail}>
                            {displayEmail}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Select
                          value={e.access_level}
                          onChange={(ev) => handleUpdateLevel(e, ev.target.value)}
                          className="w-auto h-9 px-2.5 text-[0.8125rem] font-medium"
                        >
                          <option value="READ">Viewer</option>
                          <option value="WRITE">Editor</option>
                        </Select>
                        <IconButton
                          label="Remove access"
                          size="sm"
                          onClick={() => handleRevokeById(e.id)}
                          className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 ui-transition"
                        >
                          <TrashIcon />
                        </IconButton>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* General Access Card */}
          <Card padding="p-4" className="bg-subtle space-y-3.5 rounded-[1rem]">
            <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
              General access
            </div>
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-[0.75rem] flex items-center justify-center shrink-0 ${
                  linkEnabled
                    ? 'bg-pill-success-bg text-pill-success-text'
                    : 'bg-surface border border-border-default text-secondary'
                }`}
              >
                {linkEnabled ? <GlobeIcon /> : <LockIcon />}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <Select
                  value={linkEnabled ? 'ANYONE' : 'RESTRICTED'}
                  onChange={(e) => handleLinkUpdate(e.target.value === 'ANYONE', linkLevel)}
                  disabled={linkSaving}
                  className="h-10 text-[0.875rem] font-semibold"
                >
                  <option value="RESTRICTED">Restricted</option>
                  <option value="ANYONE">Anyone with the link</option>
                </Select>
                <p className="text-[0.8125rem] text-muted m-0">
                  {linkEnabled
                    ? 'Anyone on the internet with this link can view.'
                    : 'Only people with access can open with the link.'}
                </p>
              </div>
            </div>

            {copyBtn}
          </Card>
        </div>
      </Modal>

      {toastMsg && (
        <ToastContainer>
          <Toast variant="success" title="Copied" message={toastMsg} onClose={() => setToastMsg('')} />
        </ToastContainer>
      )}
    </>
  );
}

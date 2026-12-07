import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import { membersApi } from '../api/members.js';
import { useAuth } from '../context/AuthContext.jsx';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';
import { WorkspaceAuditPage } from './WorkspaceAuditPage.jsx';
import WorkspaceGroupsTab from '../components/workspace/WorkspaceGroupsTab.jsx';
import WorkspaceRolesModal from '../components/workspace/WorkspaceRolesModal.jsx';
import MemberTreePermissionsModal from '../components/workspace/MemberTreePermissionsModal.jsx';
import {
  Card,
  StatCard,
  Button,
  IconButton,
  Input,
  SearchInput,
  Select,
  Checkbox,
  FormField,
  StatusPill,
  Avatar,
  ProgressBar,
  Tabs,
  SegmentedToggle,
  EmptyState,
  Modal,
} from '../components/ui/index.js';

// ── Icons (1.5px stroke) ───────────────────────────────────────────────────
const FolderIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);
const ServerIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
    <path d="M21 3v5h-5"/>
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
    <path d="M8 16H3v5"/>
  </svg>
);
const HardDriveIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" x2="2" y1="12" y2="12"/>
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
    <line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>
  </svg>
);
const ActivityIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
  </svg>
);

// ── Helpers ────────────────────────────────────────────────────────────────
function formatBytes(bytes, decimals = 1) {
  if (!+bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

function StatusBadge({ status, lastSeen }) {
  const isStale = status === 'ONLINE' && lastSeen && (Date.now() - new Date(lastSeen).getTime() > 90000);
  const effectiveStatus = isStale ? 'OFFLINE' : status;
  const variant = effectiveStatus === 'ONLINE' ? 'success' : effectiveStatus === 'DISCONNECTED' ? 'warning' : 'neutral';

  return (
    <StatusPill variant={variant} dot>
      {effectiveStatus}
    </StatusPill>
  );
}

function CopyIdButton({ id }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy Device ID'}
      className="px-1.5 py-0.5 text-[11px]"
    >
      {copied ? (
        <span className="text-pill-success-text font-medium text-[11px]">✓ Copied</span>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      )}
    </Button>
  );
}

function StorageBar({ used, total, free }) {
  const totalNum = Number(total) || 0;
  const usedNum = Number(used) || 0;
  const freeNum = (free !== undefined && free !== null && free !== '')
    ? Number(free)
    : Math.max(0, totalNum - usedNum);

  if (!totalNum) return <span className="text-xs text-muted">Unknown capacity</span>;

  const usedRatio = (usedNum / totalNum) * 100;
  const usedPct = usedRatio > 0 && usedRatio < 1
    ? parseFloat(usedRatio.toFixed(1))
    : Math.min(100, Math.round(usedRatio));

  const freeRatio = (freeNum / totalNum) * 100;
  const freePct = freeRatio > 0 && freeRatio < 1
    ? parseFloat(freeRatio.toFixed(1))
    : Math.max(0, Math.min(100, Math.round(freeRatio)));

  const tone = usedPct > 85 ? 'danger' : usedPct > 65 ? 'warning' : 'accent';

  return (
    <div className="flex flex-col gap-1.5 min-w-[210px]">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-primary">
          {formatBytes(usedNum)} used ({usedPct}%)
        </span>
        <span className="text-[11px] text-pill-success-text font-medium">
          {formatBytes(freeNum)} free ({freePct}%)
        </span>
      </div>
      <ProgressBar value={usedPct} tone={tone} />
      <div className="flex justify-between text-[11px] text-muted">
        <span>Capacity</span>
        <span>{formatBytes(totalNum)} total</span>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [devices,   setDevices]   = useState([]);
  const [members,   setMembers]   = useState([]);
  const [roles,     setRoles]     = useState([]);
  const [allCapabilities, setAllCapabilities] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [activeTab, setActiveTab] = useState('devices');

  const refreshRoles = useCallback(async () => {
    try {
      const r = await membersApi.getRoles(id);
      setRoles(r.data?.data || []);
      if (r.data?.allCapabilities) setAllCapabilities(r.data.allCapabilities);
    } catch (_) {}
  }, [id]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [wsRes, devRes, memRes, roleRes] = await Promise.all([
        workspacesApi.getOne(id),
        devicesApi.getByWorkspace(id),
        workspacesApi.getMembers(id).catch(() => ({ data: { data: [] } })),
        membersApi.getRoles(id).catch(() => ({ data: { data: [] } })),
      ]);
      const wsData = wsRes.data?.data;
      setWorkspace(wsData);
      if (wsData?.is_group_only) {
        setActiveTab('groups');
      }
      setDevices(devRes.data?.data || []);
      setMembers(memRes.data?.data || []);
      setRoles(roleRes.data?.data || []);
      if (roleRes.data?.allCapabilities) setAllCapabilities(roleRes.data.allCapabilities);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspace');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh device status every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      devicesApi.getByWorkspace(id)
        .then(res => setDevices(res.data?.data || []))
        .catch(() => {});
    }, 30_000);
    return () => clearInterval(interval);
  }, [id]);

  const handleDeleteDevice = async (deviceId) => {
    if (!window.confirm('Remove this device from the workspace? Files on the device are not deleted.')) return;
    try {
      await devicesApi.delete(deviceId, id);
      setDevices(prev => prev.filter(d => d.id !== deviceId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove device');
    }
  };

  // ── Member management ────────────────────────────────────────────────────
  const [showAddMember, setShowAddMember] = useState(false);
  const [addEmail,      setAddEmail]      = useState('');
  const [addLimitGB,    setAddLimitGB]    = useState('');
  const [addRoleId,     setAddRoleId]     = useState('');
  const [addExpiresAt,  setAddExpiresAt]  = useState('');
  const [addingMember,  setAddingMember]  = useState(false);
  const [addError,      setAddError]      = useState('');
  const [memberFilter,  setMemberFilter]  = useState('all'); // 'all' | 'ACTIVE' | 'INACTIVE'
  const [memberSearch,  setMemberSearch]  = useState('');
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [treePermMember, setTreePermMember] = useState(null);

  // Bulk Permissions Modal State
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [allFolders, setAllFolders] = useState([]);
  const [allFiles, setAllFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [modalAccessLevel, setModalAccessLevel] = useState('READ');
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [existingPermissions, setExistingPermissions] = useState([]);

  // Storage Limit Modal State
  const [editingLimitMember, setEditingLimitMember] = useState(null);
  const [limitInputGB, setLimitInputGB] = useState('');
  const [savingLimit, setSavingLimit] = useState(false);
  const [limitError, setLimitError] = useState('');

  // Delete Workspace Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteStep, setDeleteStep] = useState('request');
  const [deleteCode, setDeleteCode] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Device Offline Modal State
  const [showDeviceOfflineModal, setShowDeviceOfflineModal] = useState(false);

  const handleRequestDeleteCode = async () => {
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await workspacesApi.requestDelete(id);
      setDeleteStep('confirm');
    } catch (e) {
      setDeleteError(e.response?.data?.message || 'Failed to send security code');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleConfirmDeleteWorkspace = async () => {
    if (!deleteCode.trim()) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await workspacesApi.confirmDelete(id, deleteCode.trim());
      setShowDeleteModal(false);
      navigate('/dashboard');
    } catch (e) {
      setDeleteError(e.response?.data?.message || 'Failed to delete workspace');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!addEmail.trim()) return;
    setAddingMember(true); setAddError('');
    try {
      const limitBytes = addLimitGB ? parseFloat(addLimitGB) * 1073741824 : null;
      await membersApi.add(id, addEmail.trim(), addRoleId || null, limitBytes, addExpiresAt || null);
      setAddEmail(''); setAddLimitGB(''); setAddRoleId(''); setAddExpiresAt(''); setShowAddMember(false);
      const res = await workspacesApi.getMembers(id);
      setMembers(res.data?.data || []);
    } catch (e) {
      setAddError(e.response?.data?.message || 'Failed to add member. Check if the email is registered.');
    } finally { setAddingMember(false); }
  };

  const handleRemoveMember = async (authUserId) => {
    if (!window.confirm('Remove this member from the workspace?')) return;
    try {
      await membersApi.remove(id, authUserId);
      setMembers(prev => prev.filter(m => m.auth_user_id !== authUserId));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleChangeMemberRole = async (authUserId, roleId) => {
    try {
      await membersApi.changeRole(id, authUserId, roleId);
      const res = await workspacesApi.getMembers(id);
      setMembers(res.data?.data || []);
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to change role');
    }
  };

  const handleResendInvite = async (authUserId) => {
    try {
      await membersApi.resendInvite(id, authUserId);
      alert('Invitation email resent.');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to resend invite');
    }
  };

  const handleRevokeInvite = async (authUserId) => {
    if (!window.confirm('Revoke this pending invitation?')) return;
    try {
      await membersApi.revokeInvite(id, authUserId);
      setMembers(prev => prev.filter(m => m.auth_user_id !== authUserId));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to revoke invite');
    }
  };

  const handleTogglePolicy = async (key, nextVal) => {
    try {
      const res = await workspacesApi.updatePolicies(id, { [key]: nextVal });
      if (res.data?.data) setWorkspace(prev => ({ ...prev, policy_settings: res.data.data.policy_settings }));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to update policy');
    }
  };

  const handleManagePermissions = async (member) => {
    setSelectedMember(member);
    setSearchQuery('');
    setSelectedItems(new Set());
    setModalAccessLevel('READ');
    setModalError('');
    setExistingPermissions([]);
    setShowPermissionsModal(true);
    
    try {
      const [fRes, filesRes, permRes] = await Promise.all([
        foldersApi.getByWorkspace(id),
        filesApi.getByWorkspace(id, { limit: 1000 }),
        membersApi.getPermissions(id, member.auth_user_id)
      ]);
      setAllFolders(fRes.data?.data || []);
      setAllFiles(filesRes.data?.data || []);
      setExistingPermissions(permRes.data?.permissions || []);
    } catch (e) {
      setModalError('Failed to load workspace files and folders.');
    }
  };

  const handleSavePermissions = async () => {
    if (selectedItems.size === 0) {
      setModalError('Please select at least one file or folder.');
      return;
    }
    setModalSaving(true);
    setModalError('');
    try {
      const permissions = Array.from(selectedItems).map(itemKey => {
        const [type, itemId] = itemKey.split(':');
        return { id: parseInt(itemId), type, accessLevel: modalAccessLevel };
      });
      await membersApi.updatePermissionsBulk(id, selectedMember.auth_user_id, permissions);
      setSelectedItems(new Set());
      const permRes = await membersApi.getPermissions(id, selectedMember.auth_user_id);
      setExistingPermissions(permRes.data?.permissions || []);
      alert('Permissions updated successfully.');
    } catch (e) {
      setModalError(e.response?.data?.message || 'Failed to save permissions.');
    } finally {
      setModalSaving(false);
    }
  };

  const handleRevokePermission = async (type, itemId) => {
    if (!window.confirm(`Revoke this member's access to this ${type}?`)) return;
    try {
      await membersApi.revokePermission(id, selectedMember.auth_user_id, type, itemId);
      setExistingPermissions(prev => prev.filter(p => !(p.type === type && p.id === itemId)));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to revoke permission.');
    }
  };

  const handleOpenStorageLimit = (member) => {
    setEditingLimitMember(member);
    setLimitInputGB(member.storage_limit_bytes ? (member.storage_limit_bytes / 1073741824).toFixed(2) : '');
    setLimitError('');
  };

  const handleSaveStorageLimit = async () => {
    setSavingLimit(true);
    setLimitError('');
    try {
      const limitBytes = limitInputGB ? parseFloat(limitInputGB) * 1073741824 : null;
      await membersApi.updateStorageLimit(id, editingLimitMember.auth_user_id, limitBytes);
      setEditingLimitMember(null);
      const res = await workspacesApi.getMembers(id);
      setMembers(res.data?.data || []);
    } catch (e) {
      setLimitError(e.response?.data?.message || 'Failed to update storage limit.');
    } finally {
      setSavingLimit(false);
    }
  };

  const isOwner = !!workspace?.is_owner;
  const isDeviceOnline = (d) => {
    if (d.status !== 'ONLINE') return false;
    if (d.last_seen && (Date.now() - new Date(d.last_seen).getTime() > 90000)) return false;
    return true;
  };
  const onlineCount = devices.filter(isDeviceOnline).length;

  const handleBrowseFilesClick = () => {
    if (onlineCount === 0) {
      setShowDeviceOfflineModal(true);
    } else {
      navigate(`/workspaces/${id}/files`);
    }
  };

  return (
    <AppLayout
      active="/workspaces"
      breadcrumbs={[
        { label: 'Workspaces', path: '/dashboard' },
        { label: workspace?.name || 'Workspace' },
      ]}
    >
      <div className="space-y-6">
        {loading ? (
          <div className="text-center py-20 text-muted text-sm">Loading workspace…</div>
        ) : error ? (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-sm font-medium">{error}</div>
        ) : !workspace ? (
          <div className="text-center py-20 text-muted text-sm">Workspace not found.</div>
        ) : (
          <>
            {/* Header */}
            <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-card bg-accent-soft border border-border-default flex items-center justify-center text-accent-text shrink-0">
                  <FolderIcon />
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-xl font-semibold text-primary tracking-tight m-0">
                      {workspace.name}
                    </h1>
                    <StatusPill variant="success">{workspace.status}</StatusPill>
                  </div>
                  <p className="text-xs text-secondary mt-1 mb-0">
                    {workspace.description || 'No description provided'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button id="browse-files-btn" type="button" size="sm" onClick={handleBrowseFilesClick}>
                  <FolderIcon /> Browse Files
                </Button>
                <Button
                  id="transfers-btn"
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/workspaces/${id}/progress`)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="m7 16-4-4 4-4"/><path d="M3 12h18"/><path d="m17 8 4 4-4 4"/></svg> Transfers
                </Button>
                <Button id="refresh-workspace" type="button" variant="secondary" size="sm" onClick={load}>
                  <RefreshIcon /> Refresh
                </Button>
                {isOwner && (
                  <Button
                    id="delete-workspace-btn"
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setDeleteStep('request');
                      setDeleteCode('');
                      setDeleteError('');
                      setShowDeleteModal(true);
                    }}
                  >
                    <TrashIcon /> Delete Workspace
                  </Button>
                )}
              </div>
            </Card>

            {/* Stats row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard label="Devices Online" value={`${onlineCount} / ${devices.length}`} icon={<ServerIcon />} />
              <StatCard label="Members" value={members.length || '—'} icon={<UsersIcon />} />
              <StatCard label="Total Storage" value={formatBytes(devices.reduce((sum, d) => sum + (d.total_storage_bytes || 0), 0))} icon={<HardDriveIcon />} />
            </div>

            {/* Tabs */}
            <Tabs
              value={activeTab}
              onChange={setActiveTab}
              items={[
                { value: 'devices', label: 'Devices', count: devices.length, icon: <ServerIcon /> },
                { value: 'members', label: 'Members', count: members.length, icon: <UsersIcon /> },
                { value: 'groups', label: 'Groups', icon: <UsersIcon /> },
                { value: 'audit', label: 'Audit Logs', icon: <ActivityIcon /> },
              ]}
            />

            {/* Devices Tab */}
            {activeTab === 'devices' && (
              <div className="space-y-4">
                {devices.length === 0 ? (
                  <EmptyState
                    icon={<ServerIcon />}
                    title="No Devices Connected"
                    description="Install the MyStor Connector on a Windows PC, sign in, and select this workspace to register it as a storage device."
                    action={
                      <a href="/api/connector/download/latest" download className="no-underline">
                        <Button type="button" size="sm">Download Connector</Button>
                      </a>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {devices.map(device => (
                      <Card
                        key={device.id}
                        hoverable
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className={`w-10 h-10 rounded-control flex items-center justify-center shrink-0 ${
                            isDeviceOnline(device) ? 'bg-pill-success-bg text-pill-success-text' : 'bg-pill-neutral-bg text-pill-neutral-text'
                          }`}>
                            <ServerIcon />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-primary truncate">{device.device_name}</span>
                              <StatusBadge status={device.status} lastSeen={device.last_seen} />
                              <StatusPill variant="neutral">{device.os_type || 'Windows'}</StatusPill>
                            </div>
                            <div className="text-xs text-secondary mt-1.5 flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-muted">Device ID:</span>
                              <code className="font-mono text-xs text-pill-info-text bg-pill-info-bg px-2 py-0.5 rounded-control border border-border-default select-all">
                                {device.uuid || device.device_unique_id || `#${device.id}`}
                              </code>
                              <CopyIdButton id={device.uuid || device.device_unique_id || `#${device.id}`} />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 self-end sm:self-center">
                          <StorageBar
                            used={device.used_space}
                            total={device.total_storage_bytes}
                            free={device.free_space}
                          />
                          {isOwner && (
                            <IconButton
                              id={`remove-device-${device.id}`}
                              label="Remove device"
                              size="sm"
                              onClick={() => handleDeleteDevice(device.id)}
                              className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
                            >
                              <TrashIcon />
                            </IconButton>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Members Tab */}
            {activeTab === 'members' && (() => {
              const activeCount = members.filter(m => m.status === 'ACTIVE').length;
              const pendingCount = members.filter(m => m.status !== 'ACTIVE').length;
              const filteredMembers = members.filter(m => {
                if (memberFilter === 'ACTIVE' && m.status !== 'ACTIVE') return false;
                if (memberFilter === 'INACTIVE' && m.status === 'ACTIVE') return false;
                if (memberSearch.trim()) {
                  const q = memberSearch.trim().toLowerCase();
                  return (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q);
                }
                return true;
              });

              return (
              <div className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <SegmentedToggle
                      value={memberFilter}
                      onChange={setMemberFilter}
                      options={[
                        { value: 'all', label: `All (${members.length})` },
                        { value: 'ACTIVE', label: `Active (${activeCount})` },
                        { value: 'INACTIVE', label: `Pending (${pendingCount})` },
                      ]}
                    />
                    <SearchInput
                      value={memberSearch}
                      onChange={e => setMemberSearch(e.target.value)}
                      placeholder="Search members…"
                      className="w-52"
                    />
                  </div>
                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={() => setShowRolesModal(true)}>
                        Manage Roles
                      </Button>
                      <Button id="add-member-btn" type="button" size="sm" onClick={() => setShowAddMember(true)}>
                        + Add Member
                      </Button>
                    </div>
                  )}
                </div>

                {isOwner && (
                  <Card className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-primary">Security & Policy Guardrails</div>
                      <div className="text-[11px] text-secondary">Enforce workspace-wide sharing and authentication rules</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      {[
                        { key: 'allow_external_sharing', label: 'Allow External Sharing', def: true },
                        { key: 'disable_public_links_for_viewers', label: 'Block Public Links for Viewers', def: false },
                        { key: 'require_2fa_for_admins', label: 'Require 2FA for Admins', def: false },
                      ].map(pol => {
                        const checked = workspace?.policy_settings?.[pol.key] !== undefined ? !!workspace.policy_settings[pol.key] : pol.def;
                        return (
                          <label key={pol.key} className="inline-flex items-center gap-2 cursor-pointer text-primary font-medium">
                            <Checkbox
                              checked={checked}
                              onChange={e => handleTogglePolicy(pol.key, e.target.checked)}
                            />
                            <span>{pol.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </Card>
                )}

                {filteredMembers.length === 0 ? (
                  <EmptyState
                    icon={<UsersIcon />}
                    title="No Members Found"
                    description="Add members to this workspace by their MyStor email."
                  />
                ) : (
                  <Card padding="none" className="divide-y divide-border-row overflow-hidden">
                    {filteredMembers.map((m, i) => {
                      const usedBytes = parseInt(m.storage_used_bytes || 0, 10);
                      const limitBytes = m.storage_limit_bytes ? parseInt(m.storage_limit_bytes, 10) : null;
                      const pct = limitBytes ? Math.min(100, Math.round((usedBytes / limitBytes) * 100)) : 0;
                      const usedGB = (usedBytes / 1073741824).toFixed(2);
                      const limitGB = limitBytes ? (limitBytes / 1073741824).toFixed(1) : null;
                      const quotaTone = pct > 90 ? 'danger' : pct > 75 ? 'warning' : 'accent';

                      return (
                      <div key={m.id || i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-row-hover ui-transition">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <Avatar name={m.name || m.email || 'U'} size="md" />
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-primary truncate">
                                {m.name || m.email || `User ${m.auth_user_id?.slice(0, 8)}`}
                              </span>
                              {Array.isArray(m.groups) && m.groups.map(g => (
                                <StatusPill key={g.id} variant="info">
                                  {g.name}{g.role === 'GROUP_ADMIN' ? ' ★' : ''}
                                </StatusPill>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-secondary">
                              <span className="truncate max-w-[180px]">{m.email || m.auth_user_id?.slice(0, 14)}</span>
                              <span>•</span>
                              <span
                                className={isOwner && !m.is_owner ? 'cursor-pointer hover:text-accent-text underline decoration-dotted' : ''}
                                title={isOwner && !m.is_owner ? 'Click to change storage limit' : ''}
                                onClick={() => isOwner && !m.is_owner && handleOpenStorageLimit(m)}
                              >
                                {m.is_owner ? `${usedGB} GB / Unlimited` : `${usedGB} GB / ${limitGB ? `${limitGB} GB` : 'Unlimited'}`}
                              </span>
                            </div>
                            {limitBytes && !m.is_owner && (
                              <div className="w-40">
                                <ProgressBar value={pct} tone={quotaTone} />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                          <StatusPill variant={m.status === 'ACTIVE' ? 'success' : 'warning'}>
                            {m.status === 'ACTIVE' ? 'Active' : 'Pending'}
                          </StatusPill>

                          {isOwner && !m.is_owner && roles.length > 0 ? (
                            <Select
                              value={m.role_id || ''}
                              onChange={e => handleChangeMemberRole(m.auth_user_id, parseInt(e.target.value, 10))}
                              className="w-auto py-1 text-xs font-semibold"
                            >
                              {roles.map(r => (
                                <option key={r.id} value={r.id}>
                                  {r.name}
                                </option>
                              ))}
                            </Select>
                          ) : (
                            <StatusPill variant="info">{m.role_name || 'Member'}</StatusPill>
                          )}

                          {isOwner && m.status !== 'ACTIVE' && (
                            <>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => handleResendInvite(m.auth_user_id)}
                              >
                                Resend
                              </Button>
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                onClick={() => handleRevokeInvite(m.auth_user_id)}
                              >
                                Revoke
                              </Button>
                            </>
                          )}

                          {isOwner && !m.is_owner && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => setTreePermMember(m)}
                            >
                              Permissions
                            </Button>
                          )}

                          {isOwner && m.auth_user_id !== user?.userId && m.auth_user_id !== user?.id && m.auth_user_id !== user?.sub && (
                            <IconButton
                              id={`remove-member-${m.auth_user_id}`}
                              label="Remove member"
                              size="sm"
                              onClick={() => handleRemoveMember(m.auth_user_id)}
                              className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
                            >
                              <TrashIcon />
                            </IconButton>
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </Card>
                )}
              </div>
              );
            })()}

            {/* Groups Tab */}
            {activeTab === 'groups' && (
              <WorkspaceGroupsTab
                workspaceId={id}
                members={members}
                isWorkspaceAdmin={isOwner}
                currentUserId={user?.userId || user?.id || user?.sub}
              />
            )}

            {/* Audit Logs Tab */}
            {activeTab === 'audit' && (
              <WorkspaceAuditPage />
            )}
          </>
        )}
      </div>

      {/* Add Member Modal */}
      <Modal
        isOpen={showAddMember}
        onClose={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); }}
        title="Add Member"
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); setAddLimitGB(''); }}
            >
              Cancel
            </Button>
            <Button
              id="confirm-add-member"
              type="button"
              onClick={handleAddMember}
              loading={addingMember}
              disabled={!addEmail.trim()}
            >
              {addingMember ? 'Adding…' : 'Add Member'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-secondary m-0">Enter the MyStor account email of the person you want to add.</p>

          <FormField label="Email Address">
            <Input
              id="add-member-email"
              type="email"
              placeholder="user@example.com"
              value={addEmail}
              onChange={e => setAddEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddMember()}
              autoFocus
            />
          </FormField>

          <FormField label="Storage Limit (GB)">
            <Input
              type="number"
              step="0.1"
              placeholder="e.g. 5 (Leave empty for unlimited)"
              value={addLimitGB}
              onChange={e => setAddLimitGB(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddMember()}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Role">
              <Select value={addRoleId} onChange={e => setAddRoleId(e.target.value)}>
                <option value="">Default (Viewer)</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Expires At (optional)">
              <Input
                type="date"
                value={addExpiresAt}
                onChange={e => setAddExpiresAt(e.target.value)}
              />
            </FormField>
          </div>

          {addError && <div className="text-xs text-pill-danger-text font-medium">{addError}</div>}
        </div>
      </Modal>

      {/* Roles Modal */}
      {showRolesModal && (
        <WorkspaceRolesModal
          workspaceId={id}
          roles={roles}
          allCapabilities={allCapabilities}
          onClose={() => setShowRolesModal(false)}
          onRolesUpdated={refreshRoles}
        />
      )}

      {/* Tree Permissions Modal */}
      {treePermMember && (
        <MemberTreePermissionsModal
          workspaceId={id}
          member={treePermMember}
          onClose={() => setTreePermMember(null)}
        />
      )}

      {/* Bulk Permissions Modal */}
      <Modal
        isOpen={Boolean(showPermissionsModal && selectedMember)}
        onClose={() => setShowPermissionsModal(false)}
        title="Manage Permissions"
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowPermissionsModal(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSavePermissions} loading={modalSaving}>
              {modalSaving ? 'Saving...' : 'Apply Permissions'}
            </Button>
          </>
        }
      >
        {selectedMember && (
          <div className="space-y-4">
            <p className="text-xs text-secondary m-0">
              Configure item access for <strong className="text-primary">{selectedMember.name || selectedMember.email}</strong>.
            </p>

            <SearchInput
              placeholder="Search files & folders..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />

            <div className="overflow-y-auto border border-border-default rounded-card p-3 bg-subtle max-h-56 space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">Folders</div>
                {allFolders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(folder => {
                  const key = `folder:${folder.id}`;
                  return (
                    <label key={key} className="flex items-center gap-2.5 py-1 text-xs text-primary cursor-pointer hover:text-accent-text">
                      <Checkbox
                        checked={selectedItems.has(key)}
                        onChange={e => {
                          const next = new Set(selectedItems);
                          if (e.target.checked) next.add(key);
                          else next.delete(key);
                          setSelectedItems(next);
                        }}
                      />
                      📁 {folder.name}
                    </label>
                  );
                })}
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">Files</div>
                {allFiles.filter(f => (f.name || f.file_name || '').toLowerCase().includes(searchQuery.toLowerCase())).map(file => {
                  const key = `file:${file.id}`;
                  return (
                    <label key={key} className="flex items-center gap-2.5 py-1 text-xs text-primary cursor-pointer hover:text-accent-text">
                      <Checkbox
                        checked={selectedItems.has(key)}
                        onChange={e => {
                          const next = new Set(selectedItems);
                          if (e.target.checked) next.add(key);
                          else next.delete(key);
                          setSelectedItems(next);
                        }}
                      />
                      📄 {file.name || file.file_name}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-primary">Currently Granted Access</div>
              <div className="max-h-28 overflow-y-auto border border-border-default rounded-card p-2 bg-subtle">
                {existingPermissions.length === 0 ? (
                  <div className="text-xs text-muted text-center py-2">No individual file or folder access configured.</div>
                ) : (
                  <div className="space-y-1.5">
                    {existingPermissions.map(p => (
                      <div key={`${p.type}:${p.id}`} className="flex items-center justify-between text-xs px-2 py-1 rounded-control bg-surface border border-border-default">
                        <span className="truncate max-w-[65%] text-primary">
                          {p.type === 'folder' ? '📁' : '📄'} {p.name || `ID ${p.id}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusPill variant="info">{p.accessLevel}</StatusPill>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-pill-danger-text"
                            onClick={() => handleRevokePermission(p.type, p.id)}
                          >
                            Revoke
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <FormField label="Permission Level">
              <Select value={modalAccessLevel} onChange={e => setModalAccessLevel(e.target.value)}>
                <option value="READ">Read</option>
                <option value="WRITE">Write</option>
                <option value="FULL">Full Access</option>
              </Select>
            </FormField>

            {modalError && <div className="text-xs text-pill-danger-text font-medium">{modalError}</div>}
          </div>
        )}
      </Modal>

      {/* Storage Limit Modal */}
      <Modal
        isOpen={Boolean(editingLimitMember)}
        onClose={() => setEditingLimitMember(null)}
        title="Edit Storage Limit"
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setEditingLimitMember(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveStorageLimit} loading={savingLimit}>
              {savingLimit ? 'Saving...' : 'Save Limit'}
            </Button>
          </>
        }
      >
        {editingLimitMember && (
          <div className="space-y-4">
            <p className="text-xs text-secondary m-0">
              Configure capacity for <strong className="text-primary">{editingLimitMember.name || editingLimitMember.email}</strong>.
            </p>
            <FormField label="Storage Limit (GB)">
              <Input
                type="number"
                step="0.1"
                placeholder="e.g. 5 (Leave empty for unlimited)"
                value={limitInputGB}
                onChange={e => setLimitInputGB(e.target.value)}
              />
            </FormField>
            {limitError && <div className="text-xs text-pill-danger-text font-medium">{limitError}</div>}
          </div>
        )}
      </Modal>

      {/* Delete Workspace Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => !deleteLoading && setShowDeleteModal(false)}
        title="Delete Workspace"
        size="sm"
      >
        {deleteStep === 'request' ? (
          <div className="space-y-4">
            <p className="text-sm text-secondary leading-relaxed m-0">
              Are you absolutely sure you want to delete the workspace <strong className="text-primary">{workspace?.name}</strong>?
            </p>
            <div className="p-3.5 rounded-control bg-pill-danger-bg border border-danger text-xs text-pill-danger-text leading-relaxed">
              ⚠️ <strong>Warning:</strong> This action is permanent. All devices, files, and members associated with this workspace will be disconnected or removed immediately.
            </div>
            <p className="text-xs text-secondary m-0">
              To proceed, click "Send Code" below. A 6-digit security code will be sent to your email to authorize the deletion.
            </p>
            {deleteError && <div className="text-xs text-pill-danger-text font-medium">{deleteError}</div>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={deleteLoading}>
                Cancel
              </Button>
              <Button type="button" variant="danger" onClick={handleRequestDeleteCode} loading={deleteLoading}>
                {deleteLoading ? 'Sending...' : 'Send Code'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-secondary leading-relaxed m-0">
              A verification code has been sent to your email. Enter the 6-digit code below to confirm deletion.
            </p>
            <Input
              type="text"
              maxLength={6}
              placeholder="000000"
              value={deleteCode}
              onChange={e => setDeleteCode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleConfirmDeleteWorkspace()}
              className="text-center text-2xl font-mono tracking-widest py-3"
            />
            {deleteError && <div className="text-xs text-pill-danger-text font-medium">{deleteError}</div>}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleRequestDeleteCode}
                disabled={deleteLoading}
                className="text-xs text-muted hover:text-primary underline cursor-pointer bg-transparent border-none p-0"
              >
                Resend Code
              </button>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => setDeleteStep('request')} disabled={deleteLoading}>
                  Back
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={handleConfirmDeleteWorkspace}
                  loading={deleteLoading}
                  disabled={deleteCode.length !== 6}
                >
                  {deleteLoading ? 'Confirming…' : 'Confirm Delete'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Storage Device Offline Modal */}
      <Modal
        isOpen={showDeviceOfflineModal}
        onClose={() => setShowDeviceOfflineModal(false)}
        title="Storage Device Offline"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-control bg-pill-warning-bg border border-warning flex items-center justify-center text-pill-warning-text shrink-0">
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
              <h3 className="text-base font-semibold text-primary m-0">No active storage connector detected</h3>
            </div>
          </div>

          <p className="text-xs text-secondary leading-relaxed m-0">
            {devices.length === 0
              ? 'No storage device is connected to this workspace yet. To store and browse files, connect a host machine using the MyStor Connector.'
              : 'The host storage connector for this workspace is currently offline. File uploads, downloads, and previews require the connector to be actively running on your host machine.'}
          </p>

          <div className="p-3.5 rounded-control bg-pill-warning-bg border border-warning text-xs text-pill-warning-text space-y-1">
            <div className="font-semibold">💡 You can still view cached file listings</div>
            <p className="text-[11px] opacity-90 m-0">
              You can browse already indexed folders and file metadata, but live file transfers are paused until the host connector reconnects.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowDeviceOfflineModal(false)}>
              Cancel
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowDeviceOfflineModal(false);
                  navigate('/downloads');
                }}
              >
                Download Connector
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setShowDeviceOfflineModal(false);
                  navigate(`/workspaces/${id}/files`);
                }}
              >
                Browse Anyway
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}

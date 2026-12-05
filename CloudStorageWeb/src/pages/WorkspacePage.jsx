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

// ── Icons ──────────────────────────────────────────────────────────────────
const FolderIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);
const ServerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
    <path d="M21 3v5h-5"/>
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
    <path d="M8 16H3v5"/>
  </svg>
);
const HardDriveIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" x2="2" y1="12" y2="12"/>
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
    <line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>
  </svg>
);
const ActivityIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
  const isOnline = effectiveStatus === 'ONLINE';
  const isDisconnected = effectiveStatus === 'DISCONNECTED';
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      isOnline 
        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
        : isDisconnected
          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        isOnline ? 'bg-emerald-400 animate-pulse' : isDisconnected ? 'bg-amber-400' : 'bg-slate-400'
      }`} />
      {effectiveStatus}
    </span>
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
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : "Copy Device ID"}
      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors cursor-pointer"
    >
      {copied ? (
        <span className="text-emerald-500 font-medium text-[11px]">✓ Copied</span>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      )}
    </button>
  );
}

function StorageBar({ used, total, free }) {
  const totalNum = Number(total) || 0;
  const usedNum = Number(used) || 0;
  const freeNum = (free !== undefined && free !== null && free !== '') 
    ? Number(free) 
    : Math.max(0, totalNum - usedNum);

  if (!totalNum) return <span className="text-xs text-slate-400">Unknown capacity</span>;

  // Percentage of storage USED
  const usedRatio = (usedNum / totalNum) * 100;
  const usedPct = usedRatio > 0 && usedRatio < 1 
    ? parseFloat(usedRatio.toFixed(1)) 
    : Math.min(100, Math.round(usedRatio));

  // Percentage of storage FREE / AVAILABLE
  const freeRatio = (freeNum / totalNum) * 100;
  const freePct = freeRatio > 0 && freeRatio < 1
    ? parseFloat(freeRatio.toFixed(1))
    : Math.max(0, Math.min(100, Math.round(freeRatio)));

  const barColor = usedPct > 85 ? 'bg-rose-500' : usedPct > 65 ? 'bg-amber-500' : 'bg-blue-600';

  return (
    <div className="flex flex-col gap-1.5 min-w-[210px]">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {formatBytes(usedNum)} used ({usedPct}%)
        </span>
        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
          {formatBytes(freeNum)} free ({freePct}%)
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-700/50">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-500`}
          style={{ width: `${Math.max(usedPct > 0 ? 2 : 0, usedPct)}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] text-slate-400">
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
          <div className="text-center py-20 text-slate-400">Loading workspace…</div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
        ) : !workspace ? (
          <div className="text-center py-20 text-slate-400">Workspace not found.</div>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
                  <FolderIcon />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                      {workspace.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      {workspace.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {workspace.description || 'No description provided'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  id="browse-files-btn"
                  type="button"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                  onClick={handleBrowseFilesClick}
                >
                  <FolderIcon /> Browse Files
                </button>
                <button
                  id="transfers-btn"
                  type="button"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                  onClick={() => navigate(`/workspaces/${id}/progress`)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Transfers
                </button>
                <button
                  id="refresh-workspace"
                  type="button"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                  onClick={load}
                >
                  <RefreshIcon /> Refresh
                </button>
                {isOwner && (
                  <button
                    id="delete-workspace-btn"
                    type="button"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 transition-all cursor-pointer"
                    onClick={() => {
                      setDeleteStep('request');
                      setDeleteCode('');
                      setDeleteError('');
                      setShowDeleteModal(true);
                    }}
                  >
                    <TrashIcon /> Delete Workspace
                  </button>
                )}
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <ServerIcon />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{onlineCount} / {devices.length}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Devices Online</div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <UsersIcon />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{members.length || '—'}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Members</div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                  <HardDriveIcon />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {formatBytes(devices.reduce((sum, d) => sum + (d.total_storage_bytes || 0), 0))}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Total Storage</div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1 overflow-x-auto">
              {[
                { id: 'devices', label: 'Devices', count: devices.length, icon: <ServerIcon /> },
                { id: 'members', label: 'Members', count: members.length, icon: <UsersIcon /> },
                { id: 'groups', label: 'Groups', icon: <UsersIcon /> },
                { id: 'audit', label: 'Audit Logs', icon: <ActivityIcon /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* ── Devices Tab ── */}
            {activeTab === 'devices' && (
              <div className="space-y-4">
                {devices.length === 0 ? (
                  <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
                      <ServerIcon />
                    </div>
                    <div className="max-w-md mx-auto space-y-1">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">No Devices Connected</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Install the MyStor Connector on a Windows PC, sign in, and select this workspace to register it as a storage device.
                      </p>
                    </div>
                    <a
                      href="/api/connector/download/latest"
                      download
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all"
                    >
                      Download Connector
                    </a>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {devices.map(device => (
                      <div
                        key={device.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isDeviceOnline(device) ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-400'
                          }`}>
                            <ServerIcon />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{device.device_name}</span>
                              <StatusBadge status={device.status} lastSeen={device.last_seen} />
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {device.os_type || 'Windows'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-slate-400">Device ID:</span>
                              <code className="font-mono text-xs text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20 select-all">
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
                            <button
                              id={`remove-device-${device.id}`}
                              type="button"
                              title="Remove device"
                              onClick={() => handleDeleteDevice(device.id)}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <TrashIcon />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Members Tab ── */}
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
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
                      {[
                        { id: 'all', label: `All (${members.length})` },
                        { id: 'ACTIVE', label: `Active (${activeCount})` },
                        { id: 'INACTIVE', label: `Pending (${pendingCount})` },
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setMemberFilter(f.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            memberFilter === f.id
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={e => setMemberSearch(e.target.value)}
                      placeholder="Search members…"
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRolesModal(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                      >
                        Manage Roles
                      </button>
                      <button
                        id="add-member-btn"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                        onClick={() => setShowAddMember(true)}
                      >
                        + Add Member
                      </button>
                    </div>
                  )}
                </div>

                {isOwner && (
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Security & Policy Guardrails</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Enforce workspace-wide sharing and authentication rules</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      {[
                        { key: 'allow_external_sharing', label: 'Allow External Sharing', def: true },
                        { key: 'disable_public_links_for_viewers', label: 'Block Public Links for Viewers', def: false },
                        { key: 'require_2fa_for_admins', label: 'Require 2FA for Admins', def: false },
                      ].map(pol => {
                        const checked = workspace?.policy_settings?.[pol.key] !== undefined ? !!workspace.policy_settings[pol.key] : pol.def;
                        return (
                          <label key={pol.key} className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={e => handleTogglePolicy(pol.key, e.target.checked)}
                              className="w-4 h-4 accent-blue-600 rounded"
                            />
                            <span>{pol.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredMembers.length === 0 ? (
                  <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center mx-auto">
                      <UsersIcon />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No Members Found</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Add members to this workspace by their MyStor email.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/60 shadow-sm">
                    {filteredMembers.map((m, i) => {
                      const usedBytes = parseInt(m.storage_used_bytes || 0, 10);
                      const limitBytes = m.storage_limit_bytes ? parseInt(m.storage_limit_bytes, 10) : null;
                      const pct = limitBytes ? Math.min(100, Math.round((usedBytes / limitBytes) * 100)) : 0;
                      const usedGB = (usedBytes / 1073741824).toFixed(2);
                      const limitGB = limitBytes ? (limitBytes / 1073741824).toFixed(1) : null;

                      return (
                      <div key={m.id || i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4.5 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm">
                            {(m.name || m.email || 'U')[0].toUpperCase()}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                                {m.name || m.email || `User ${m.auth_user_id?.slice(0, 8)}`}
                              </span>
                              {Array.isArray(m.groups) && m.groups.map(g => (
                                <span
                                  key={g.id}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                                  style={{
                                    background: `${g.color || '#3b82f6'}18`,
                                    color: g.color || '#3b82f6',
                                    borderColor: `${g.color || '#3b82f6'}40`,
                                  }}
                                >
                                  {g.name}{g.role === 'GROUP_ADMIN' ? ' ★' : ''}
                                </span>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="truncate max-w-[180px]">{m.email || m.auth_user_id?.slice(0, 14)}</span>
                              <span>•</span>
                              <span
                                className={`${isOwner && !m.is_owner ? 'cursor-pointer hover:text-blue-400 underline decoration-dotted' : ''}`}
                                title={isOwner && !m.is_owner ? 'Click to change storage limit' : ''}
                                onClick={() => isOwner && !m.is_owner && handleOpenStorageLimit(m)}
                              >
                                {m.is_owner ? `${usedGB} GB / Unlimited` : `${usedGB} GB / ${limitGB ? `${limitGB} GB` : 'Unlimited'}`}
                              </span>
                            </div>
                            {limitBytes && !m.is_owner && (
                              <div className="w-40 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${pct > 90 ? 'bg-rose-500' : pct > 75 ? 'bg-amber-500' : 'bg-blue-500'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            m.status === 'ACTIVE' 
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                              : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          }`}>
                            {m.status === 'ACTIVE' ? 'Active' : 'Pending'}
                          </span>

                          {isOwner && !m.is_owner && roles.length > 0 ? (
                            <select
                              value={m.role_id || ''}
                              onChange={e => handleChangeMemberRole(m.auth_user_id, parseInt(e.target.value, 10))}
                              className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 cursor-pointer"
                            >
                              {roles.map(r => (
                                <option key={r.id} value={r.id} className="bg-slate-900 text-slate-100">
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
                              {m.role_name || 'Member'}
                            </span>
                          )}

                          {isOwner && m.status !== 'ACTIVE' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleResendInvite(m.auth_user_id)}
                                className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 cursor-pointer"
                              >
                                Resend
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevokeInvite(m.auth_user_id)}
                                className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 cursor-pointer"
                              >
                                Revoke
                              </button>
                            </>
                          )}

                          {isOwner && !m.is_owner && (
                            <button
                              className="px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                              onClick={() => setTreePermMember(m)}
                            >
                              Permissions
                            </button>
                          )}

                          {isOwner && m.auth_user_id !== user?.userId && m.auth_user_id !== user?.id && m.auth_user_id !== user?.sub && (
                            <button
                              id={`remove-member-${m.auth_user_id}`}
                              title="Remove member"
                              onClick={() => handleRemoveMember(m.auth_user_id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <TrashIcon />
                            </button>
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
              );
            })()}

            {/* ── Groups Tab ── */}
            {activeTab === 'groups' && (
              <WorkspaceGroupsTab
                workspaceId={id}
                members={members}
                isWorkspaceAdmin={isOwner}
                currentUserId={user?.userId || user?.id || user?.sub}
              />
            )}

            {/* ── Audit Logs Tab ── */}
            {activeTab === 'audit' && (
              <WorkspaceAuditPage />
            )}
          </>
        )}
      </div>

      {/* ── Add Member Modal ── */}
      {showAddMember && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); }}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Add Member</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Enter the MyStor account email of the person you want to add.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  id="add-member-email"
                  type="email"
                  placeholder="user@example.com"
                  value={addEmail}
                  onChange={e => setAddEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddMember()}
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Storage Limit (GB)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 5 (Leave empty for unlimited)"
                  value={addLimitGB}
                  onChange={e => setAddLimitGB(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddMember()}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Role</label>
                  <select
                    value={addRoleId}
                    onChange={e => setAddRoleId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  >
                    <option value="">Default (Viewer)</option>
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Expires At (optional)</label>
                  <input
                    type="date"
                    value={addExpiresAt}
                    onChange={e => setAddExpiresAt(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs"
                  />
                </div>
              </div>
            </div>

            {addError && <div className="text-xs text-rose-500">{addError}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); setAddLimitGB(''); }}
              >
                Cancel
              </button>
              <button
                id="confirm-add-member"
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                onClick={handleAddMember}
                disabled={addingMember || !addEmail.trim()}
              >
                {addingMember ? 'Adding…' : 'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Roles Modal ── */}
      {showRolesModal && (
        <WorkspaceRolesModal
          workspaceId={id}
          roles={roles}
          allCapabilities={allCapabilities}
          onClose={() => setShowRolesModal(false)}
          onRolesUpdated={refreshRoles}
        />
      )}

      {/* ── Tree Permissions Modal ── */}
      {treePermMember && (
        <MemberTreePermissionsModal
          workspaceId={id}
          member={treePermMember}
          onClose={() => setTreePermMember(null)}
        />
      )}

      {/* ── Bulk Permissions Modal ── */}
      {showPermissionsModal && selectedMember && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setShowPermissionsModal(false)}>
          <div className="w-full max-w-lg max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl flex flex-col space-y-4" onClick={e => e.stopPropagation()}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Manage Permissions</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure item access for <strong className="text-slate-700 dark:text-slate-200">{selectedMember.name || selectedMember.email}</strong>.
              </p>
            </div>

            <input
              type="text"
              placeholder="Search files & folders..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />

            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 max-h-56 space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">Folders</div>
                {allFolders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(folder => {
                  const key = `folder:${folder.id}`;
                  return (
                    <label key={key} className="flex items-center gap-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 cursor-pointer hover:text-blue-500">
                      <input
                        type="checkbox"
                        checked={selectedItems.has(key)}
                        onChange={e => {
                          const next = new Set(selectedItems);
                          if (e.target.checked) next.add(key);
                          else next.delete(key);
                          setSelectedItems(next);
                        }}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      📁 {folder.name}
                    </label>
                  );
                })}
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">Files</div>
                {allFiles.filter(f => (f.name || f.file_name || '').toLowerCase().includes(searchQuery.toLowerCase())).map(file => {
                  const key = `file:${file.id}`;
                  return (
                    <label key={key} className="flex items-center gap-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 cursor-pointer hover:text-blue-500">
                      <input
                        type="checkbox"
                        checked={selectedItems.has(key)}
                        onChange={e => {
                          const next = new Set(selectedItems);
                          if (e.target.checked) next.add(key);
                          else next.delete(key);
                          setSelectedItems(next);
                        }}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      📄 {file.name || file.file_name}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Existing Permissions */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Currently Granted Access</div>
              <div className="max-h-28 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2 bg-slate-50 dark:bg-slate-950">
                {existingPermissions.length === 0 ? (
                  <div className="text-xs text-slate-400 text-center py-2">No individual file or folder access configured.</div>
                ) : (
                  <div className="space-y-1.5">
                    {existingPermissions.map(p => (
                      <div key={`${p.type}:${p.id}`} className="flex items-center justify-between text-xs px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <span className="truncate max-w-[65%] text-slate-700 dark:text-slate-300">
                          {p.type === 'folder' ? '📁' : '📄'} {p.name || `ID ${p.id}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400">{p.accessLevel}</span>
                          <button
                            type="button"
                            onClick={() => handleRevokePermission(p.type, p.id)}
                            className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Permission Level</label>
              <select
                value={modalAccessLevel}
                onChange={e => setModalAccessLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="READ">Read</option>
                <option value="WRITE">Write</option>
                <option value="FULL">Full Access</option>
              </select>
            </div>

            {modalError && <div className="text-xs text-rose-500">{modalError}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setShowPermissionsModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                onClick={handleSavePermissions}
                disabled={modalSaving}
              >
                {modalSaving ? 'Saving...' : 'Apply Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Storage Limit Modal ── */}
      {editingLimitMember && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setEditingLimitMember(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Edit Storage Limit</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure capacity for <strong className="text-slate-700 dark:text-slate-200">{editingLimitMember.name || editingLimitMember.email}</strong>.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Storage Limit (GB)</label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 5 (Leave empty for unlimited)"
                value={limitInputGB}
                onChange={e => setLimitInputGB(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            {limitError && <div className="text-xs text-rose-500">{limitError}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setEditingLimitMember(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                onClick={handleSaveStorageLimit}
                disabled={savingLimit}
              >
                {savingLimit ? 'Saving...' : 'Save Limit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Workspace Modal ── */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => !deleteLoading && setShowDeleteModal(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-rose-500">Delete Workspace</h3>

            {deleteStep === 'request' ? (
              <>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Are you absolutely sure you want to delete the workspace <strong className="text-slate-900 dark:text-slate-100">{workspace.name}</strong>?
                </p>
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 leading-relaxed">
                  ⚠️ <strong>Warning:</strong> This action is permanent. All devices, files, and members associated with this workspace will be disconnected or removed immediately.
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  To proceed, click "Send Code" below. A 6-digit security code will be sent to your email to authorize the deletion.
                </p>

                {deleteError && <div className="text-xs text-rose-500">{deleteError}</div>}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    onClick={() => setShowDeleteModal(false)}
                    disabled={deleteLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                    onClick={handleRequestDeleteCode}
                    disabled={deleteLoading}
                  >
                    {deleteLoading ? 'Sending...' : 'Send Code'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  A verification code has been sent to your email. Enter the 6-digit code below to confirm deletion.
                </p>

                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={deleteCode}
                  onChange={e => setDeleteCode(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleConfirmDeleteWorkspace()}
                  className="w-full text-center text-2xl font-mono tracking-widest py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />

                {deleteError && <div className="text-xs text-rose-500">{deleteError}</div>}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={handleRequestDeleteCode}
                    disabled={deleteLoading}
                    className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
                  >
                    Resend Code
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      onClick={() => setDeleteStep('request')}
                      disabled={deleteLoading}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/20 disabled:opacity-50 transition-colors cursor-pointer"
                      onClick={handleConfirmDeleteWorkspace}
                      disabled={deleteLoading || deleteCode.length !== 6}
                    >
                      {deleteLoading ? 'Confirming…' : 'Confirm Delete'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* ── Storage Device Offline Modal ── */}
      {showDeviceOfflineModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setShowDeviceOfflineModal(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Storage Device Offline</h3>
                <p className="text-xs text-amber-500 font-medium">No active storage connector detected</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {devices.length === 0
                ? "No storage device is connected to this workspace yet. To store and browse files, connect a host machine using the MyStor Connector."
                : "The host storage connector for this workspace is currently offline. File uploads, downloads, and previews require the connector to be actively running on your host machine."}
            </p>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <span>💡 You can still view cached file listings</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                You can browse already indexed folders and file metadata, but live file transfers are paused until the host connector reconnects.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
                onClick={() => setShowDeviceOfflineModal(false)}
              >
                Cancel
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  onClick={() => {
                    setShowDeviceOfflineModal(false);
                    navigate('/downloads');
                  }}
                >
                  Download Connector
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
                  onClick={() => {
                    setShowDeviceOfflineModal(false);
                    navigate(`/workspaces/${id}/files`);
                  }}
                >
                  Browse Anyway
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

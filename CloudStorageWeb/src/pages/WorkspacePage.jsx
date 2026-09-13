import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Sidebar } from './DashboardPage.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import { membersApi } from '../api/members.js';
import { useAuth } from '../context/AuthContext.jsx';
import { foldersApi } from '../api/folders.js';
import { filesApi } from '../api/files.js';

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
const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>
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
const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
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

function timeAgo(dateStr) {
  if (!dateStr) return 'never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function StatusBadge({ status }) {
  const colors = {
    ONLINE:       { bg: 'rgba(16,185,129,0.1)',  color: '#10B981', border: 'rgba(16,185,129,0.25)' },
    OFFLINE:      { bg: 'rgba(100,116,139,0.1)', color: '#94A3B8', border: 'rgba(100,116,139,0.25)' },
    DISCONNECTED: { bg: 'rgba(245,158,11,0.1)',  color: '#F59E0B', border: 'rgba(245,158,11,0.25)' },
  };
  const c = colors[status] || colors.OFFLINE;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%', background: c.color,
        ...(status === 'ONLINE' ? { animation: 'pulse-dot 2s infinite' } : {}),
      }} />
      {status}
    </span>
  );
}

// ── Storage bar ────────────────────────────────────────────────────────────
function StorageBar({ used, total }) {
  if (!total) return <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Unknown capacity</span>;
  const pct = Math.min(100, Math.round((used / total) * 100));
  const barColor = pct > 85 ? '#ef4444' : pct > 65 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 120 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        <span>{formatBytes(used || 0)} used</span>
        <span>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: barColor, transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{formatBytes(total)} total</div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
import { WorkspaceAuditPage } from './WorkspaceAuditPage.jsx';

export default function WorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [devices,   setDevices]   = useState([]);
  const [members,   setMembers]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [activeTab, setActiveTab] = useState('devices');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [wsRes, devRes, memRes] = await Promise.all([
        workspacesApi.getOne(id),
        devicesApi.getByWorkspace(id),
        workspacesApi.getMembers(id).catch(() => ({ data: { data: [] } })),
      ]);
      setWorkspace(wsRes.data?.data);
      setDevices(devRes.data?.data || []);
      setMembers(memRes.data?.data || []);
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
  const [addingMember,  setAddingMember]  = useState(false);
  const [addError,      setAddError]      = useState('');

  // Bulk Permissions Modal State
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [allFolders, setAllFolders] = useState([]);
  const [allFiles, setAllFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState(new Set()); // set of "type:id" strings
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
  const [deleteStep, setDeleteStep] = useState('request'); // 'request' | 'confirm'
  const [deleteCode, setDeleteCode] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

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
      await membersApi.add(id, addEmail.trim(), null, limitBytes);
      setAddEmail(''); setAddLimitGB(''); setShowAddMember(false);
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
      // Refresh the existing permissions list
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
  const onlineCount = devices.filter(d => d.status === 'ONLINE').length;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/workspaces" />

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>

        {/* Back nav */}
        <button
          id="back-to-dashboard"
          type="button"
          onClick={() => navigate('/dashboard')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: 24, padding: 0,
          }}
        >
          <ArrowLeftIcon /> Back to Dashboard
        </button>

        {loading ? (
          <div style={{ color: 'var(--text-muted)', padding: '48px 0', textAlign: 'center' }}>Loading workspace…</div>
        ) : error ? (
          <div className="alert alert-error" style={{ marginBottom: 24 }}>{error}</div>
        ) : !workspace ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 48 }}>Workspace not found.</div>
        ) : (
          <>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32, gap: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 14,
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.2))',
                  border: '1px solid rgba(59,130,246,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)',
                }}>
                  <FolderIcon />
                </div>
                <div>
                  <h1 style={{ fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 2 }}>
                    {workspace.name}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    {workspace.description || 'No description'} · <span style={{ color: 'var(--accent-green)' }}>{workspace.status}</span>
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button
                  id="browse-files-btn"
                  type="button"
                  className="btn btn-primary"
                  style={{ width: 'auto', padding: '8px 14px', gap: 6, fontSize: '0.8125rem' }}
                  onClick={() => navigate(`/workspaces/${id}/files`)}
                >
                  <FolderIcon /> Browse Files
                </button>
                <button
                  id="transfers-btn"
                  type="button"
                  className="btn btn-outline"
                  style={{ width: 'auto', padding: '8px 14px', gap: 6, fontSize: '0.8125rem', color: 'var(--text-primary)' }}
                  onClick={() => navigate(`/workspaces/${id}/progress`)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Transfers
                </button>
                <button
                  id="refresh-workspace"
                  type="button"
                  className="btn btn-outline"
                  style={{ width: 'auto', padding: '8px 14px', gap: 6, fontSize: '0.8125rem' }}
                  onClick={load}
                >
                  <RefreshIcon /> Refresh
                </button>
                {isOwner && (
                  <button
                    id="delete-workspace-btn"
                    type="button"
                    className="btn btn-outline"
                    style={{ width: 'auto', padding: '8px 14px', gap: 6, fontSize: '0.8125rem', borderColor: '#ef4444', color: '#ef4444' }}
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
              {[
                {
                  icon: <ServerIcon />, color: 'blue',
                  value: `${onlineCount} / ${devices.length}`,
                  label: 'Devices Online',
                },
                {
                  icon: <UsersIcon />, color: 'purple',
                  value: members.length || '—',
                  label: 'Members',
                },
                {
                  icon: <HardDriveIcon />, color: 'cyan',
                  value: formatBytes(devices.reduce((sum, d) => sum + (d.total_storage_bytes || 0), 0)),
                  label: 'Total Storage',
                },
              ].map((s, i) => (
                <div className="stat-card" key={i}>
                  <div className={`stat-icon ${s.color}`} style={{ width: 36, height: 36 }}>{s.icon}</div>
                  <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--border-default)', paddingBottom: 0 }}>
              {[
                { id: 'devices', label: 'Devices', icon: <ServerIcon /> },
                { id: 'members', label: 'Members', icon: <UsersIcon /> },
                { id: 'audit', label: 'Audit Logs', icon: <ActivityIcon /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '10px 16px',
                    background: 'transparent', border: 'none',
                    borderBottom: activeTab === tab.id ? '2px solid var(--accent-blue)' : '2px solid transparent',
                    color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: activeTab === tab.id ? 600 : 400,
                    fontSize: '0.875rem', cursor: 'pointer',
                    marginBottom: '-1px', transition: 'all 0.15s',
                  }}
                >
                  {tab.icon} {tab.label}
                  {tab.id === 'devices' && (
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700,
                      padding: '1px 6px', borderRadius: 10,
                      background: 'rgba(59,130,246,0.12)', color: 'var(--accent-blue)',
                    }}>{devices.length}</span>
                  )}
                  {tab.id === 'members' && members.length > 0 && (
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700,
                      padding: '1px 6px', borderRadius: 10,
                      background: 'rgba(139,92,246,0.12)', color: 'var(--accent-purple)',
                    }}>{members.length}</span>
                  )}
                </button>
              ))}
            </div>

            {/* ── Devices tab ── */}
            {activeTab === 'devices' && (
              <>
                {devices.length === 0 ? (
                  <div className="empty-state">
                    <ServerIcon />
                    <h3>No Devices Connected</h3>
                    <p>
                      Install the MSPK Connector on a Windows PC, sign in, and select this workspace
                      to register it as a storage device.
                    </p>
                    <a
                      href="http://localhost:5000/api/connector/download/latest"
                      download
                      className="btn btn-primary"
                      style={{ width: 'auto', padding: '10px 20px', textDecoration: 'none' }}
                    >
                      Download Connector
                    </a>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {devices.map(device => (
                      <div
                        key={device.id}
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 14,
                          padding: '20px 24px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 20,
                          transition: 'border-color 0.2s',
                          ...(device.status === 'ONLINE' ? { borderColor: 'rgba(16,185,129,0.2)' } : {}),
                        }}
                      >
                        {/* Device icon */}
                        <div style={{
                          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                          background: device.status === 'ONLINE'
                            ? 'rgba(16,185,129,0.1)'
                            : 'rgba(100,116,139,0.1)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: device.status === 'ONLINE' ? '#10B981' : 'var(--text-muted)',
                        }}>
                          <ServerIcon />
                        </div>

                        {/* Device info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{device.device_name}</span>
                            <StatusBadge status={device.status} />
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', background: 'var(--bg-secondary)', padding: '2px 7px', borderRadius: 6 }}>
                              {device.os_type}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Connector ID:</span>
                              <code style={{
                                fontFamily: 'monospace',
                                fontSize: '0.72rem',
                                background: 'rgba(59,130,246,0.1)',
                                color: 'var(--accent-blue)',
                                border: '1px solid rgba(59,130,246,0.2)',
                                padding: '1px 6px',
                                borderRadius: 4,
                                userSelect: 'all'
                              }}>
                                {device.uuid || `#${device.id}`}
                              </code>
                            </span>
                            {device.storage_path && (
                              <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>📁 {device.storage_path}</span>
                            )}
                            <span>Last seen: {timeAgo(device.last_seen)}</span>
                          </div>
                        </div>

                        {/* Storage bar */}
                        <div style={{ minWidth: 160, flexShrink: 0 }}>
                          <StorageBar
                            used={device.used_space}
                            total={device.total_storage_bytes}
                          />
                        </div>

                        {/* Remove button */}
                        {isOwner && (
                          <button
                            id={`remove-device-${device.id}`}
                            type="button"
                            title="Remove device"
                            onClick={() => handleDeleteDevice(device.id)}
                            style={{
                              background: 'transparent', border: 'none', cursor: 'pointer',
                              color: 'var(--text-muted)', padding: 6, borderRadius: 6,
                              flexShrink: 0, transition: 'color 0.15s, background 0.15s',
                            }}
                            onMouseOver={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
                            onMouseOut={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'; }}
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ── Members tab ── */}
            {activeTab === 'members' && (
              <>
                {/* Add Member Modal */}
                {showAddMember && (
                  <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
                  }} onClick={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); }}>
                    <div onClick={e => e.stopPropagation()} style={{
                      background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                      borderRadius: 14, padding: 28, width: 380,
                    }}>
                      <h3 style={{ fontWeight: 700, marginBottom: 4 }}>Add Member</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16 }}>
                        Enter the MSPK account email of the person you want to add.
                      </p>
                      <input
                        id="add-member-email"
                        className="form-input"
                        type="email"
                        placeholder="user@example.com"
                        value={addEmail}
                        onChange={e => setAddEmail(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddMember()}
                        autoFocus
                        style={{ marginBottom: 12 }}
                      />
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>Storage Limit (GB)</label>
                      <input
                        className="form-input"
                        type="number"
                        step="0.1"
                        placeholder="e.g. 5 (Leave empty for unlimited)"
                        value={addLimitGB}
                        onChange={e => setAddLimitGB(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddMember()}
                        style={{ marginBottom: 16 }}
                      />
                      {addError && <div style={{ color: '#fca5a5', fontSize: '0.78rem', marginBottom: 10 }}>{addError}</div>}
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }}
                          onClick={() => { setShowAddMember(false); setAddError(''); setAddEmail(''); setAddLimitGB(''); }}>Cancel</button>
                        <button id="confirm-add-member" className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.8125rem' }}
                          onClick={handleAddMember} disabled={addingMember || !addEmail.trim()}>
                          {addingMember ? 'Adding…' : 'Add Member'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{members.length} member{members.length !== 1 ? 's' : ''}</span>
                  {isOwner && (
                    <button id="add-member-btn" className="btn btn-primary"
                      style={{ width: 'auto', padding: '8px 14px', gap: 6, fontSize: '0.8125rem' }}
                      onClick={() => setShowAddMember(true)}>
                      + Add Member
                    </button>
                  )}
                </div>

                {members.length === 0 ? (
                  <div className="empty-state">
                    <UsersIcon />
                    <h3>No Members Yet</h3>
                    <p>Add members to this workspace by their MSPK account email.</p>
                  </div>
                ) : (
                  <div style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 14, overflow: 'hidden',
                  }}>
                    {members.map((m, i) => (
                      <div key={m.id || i} style={{
                        display: 'flex', alignItems: 'center', gap: 14,
                        padding: '14px 20px',
                        borderBottom: i < members.length - 1 ? '1px solid var(--border-default)' : 'none',
                      }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: 'var(--gradient-brand)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.8rem', fontWeight: 700, color: 'white', flexShrink: 0,
                        }}>
                          {(m.name || m.email || 'U')[0].toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.name || m.email || `User ${m.auth_user_id?.slice(0, 8)}`}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontFamily: 'monospace' }}>{m.auth_user_id?.slice(0, 16)}…</span>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>•</span>
                            <span 
                              style={{ 
                                color: 'var(--text-muted)', 
                                fontSize: '0.75rem',
                                cursor: isOwner && !m.is_owner ? 'pointer' : 'default',
                                textDecoration: isOwner && !m.is_owner ? 'underline dotted' : 'none'
                              }}
                              title={isOwner && !m.is_owner ? "Click to change storage limit" : ""}
                              onClick={() => isOwner && !m.is_owner && handleOpenStorageLimit(m)}
                            >
                              Quota: {m.is_owner ? 'Unlimited' : (m.storage_limit_bytes ? `${(m.storage_limit_bytes / 1073741824).toFixed(1)} GB` : 'Unlimited')}
                            </span>
                          </div>
                        </div>
                        <span style={{
                          fontSize: '0.75rem', fontWeight: 600, padding: '3px 10px',
                          borderRadius: 20,
                          background: m.status === 'ACTIVE' ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)',
                          color: m.status === 'ACTIVE' ? 'var(--accent-green)' : 'var(--text-muted)',
                          border: m.status === 'ACTIVE' ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(100,116,139,0.2)',
                          marginRight: 8
                        }}>
                          {m.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                        </span>
                        <span style={{
                          fontSize: '0.75rem', fontWeight: 600, padding: '3px 10px',
                          borderRadius: 20, background: 'rgba(139,92,246,0.1)',
                          color: 'var(--accent-purple)', border: '1px solid rgba(139,92,246,0.2)',
                          marginRight: 8
                        }}>
                          {m.role_name || 'Member'}
                        </span>
                        {isOwner && !m.is_owner && (
                          <button
                            className="btn btn-outline"
                            style={{ 
                              width: 'auto', padding: '6px 12px', fontSize: '0.75rem',
                              opacity: m.status === 'ACTIVE' ? 1 : 0.5,
                              cursor: m.status === 'ACTIVE' ? 'pointer' : 'not-allowed',
                              marginRight: 8
                            }}
                            disabled={m.status !== 'ACTIVE'}
                            onClick={() => handleManagePermissions(m)}
                          >
                            Permissions
                          </button>
                        )}
                        {isOwner && m.auth_user_id !== user?.userId && m.auth_user_id !== user?.id && m.auth_user_id !== user?.sub && (
                          <button
                            id={`remove-member-${m.auth_user_id}`}
                            title="Remove member"
                            onClick={() => handleRemoveMember(m.auth_user_id)}
                            style={{
                              background: 'transparent', border: 'none', cursor: 'pointer',
                              color: 'var(--text-muted)', padding: 6, borderRadius: 6,
                              flexShrink: 0, transition: 'color 0.15s',
                            }}
                            onMouseOver={e => { e.currentTarget.style.color = '#ef4444'; }}
                            onMouseOut={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Audit tab */}
            {activeTab === 'audit' && (
              <WorkspaceAuditPage />
            )}
          </>
        )}
      </main>

      {/* Bulk Permissions Modal */}
      {showPermissionsModal && selectedMember && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          fontFamily: 'Inter, system-ui, sans-serif'
        }} onClick={() => setShowPermissionsModal(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 14, padding: 28, width: 500, maxHeight: '85vh',
            display: 'flex', flexDirection: 'column'
          }}>
            <h3 style={{ fontWeight: 700, marginBottom: 4 }}>Manage Permissions</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16 }}>
              Set file and folder permissions for <strong>{selectedMember.name || selectedMember.email}</strong>.
            </p>

            <div style={{ marginBottom: 12 }}>
              <input
                className="form-input"
                type="text"
                placeholder="Search files & folders..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{
              flex: 1, overflowY: 'auto', border: '1px solid var(--border-default)',
              borderRadius: 8, padding: 12, marginBottom: 16, background: 'var(--bg-primary)',
              maxHeight: 250
            }}>
              {/* Folders Section */}
              <div style={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                Folders
              </div>
              {allFolders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(folder => {
                const key = `folder:${folder.id}`;
                return (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', cursor: 'pointer', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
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

              {/* Files Section */}
              <div style={{ fontWeight: 600, fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 16, marginBottom: 8 }}>
                Files
              </div>
              {allFiles.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).map(file => {
                const key = `file:${file.id}`;
                return (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', cursor: 'pointer', fontSize: '0.875rem' }}>
                    <input
                      type="checkbox"
                      checked={selectedItems.has(key)}
                      onChange={e => {
                        const next = new Set(selectedItems);
                        if (e.target.checked) next.add(key);
                        else next.delete(key);
                        setSelectedItems(next);
                      }}
                    />
                    📄 {file.name}
                  </label>
                );
              })}
            </div>

            {/* Existing Permissions list */}
            <div style={{ marginTop: 8, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: 6 }}>
                Currently Granted Access
              </div>
              <div style={{
                maxHeight: 120, overflowY: 'auto', border: '1px solid var(--border-default)',
                borderRadius: 8, padding: 8, background: 'var(--bg-primary)'
              }}>
                {existingPermissions.length === 0 ? (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>
                    No specific file or folder access configured.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {existingPermissions.map(p => (
                      <div key={`${p.type}:${p.id}`} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        fontSize: '0.75rem', padding: '4px 6px', background: 'var(--bg-secondary)',
                        borderRadius: 6, border: '1px solid var(--border-default)'
                      }}>
                        <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '65%' }}>
                          {p.type === 'folder' ? '📁' : '📄'} {p.name || `ID ${p.id}`}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            fontSize: '0.65rem', fontWeight: 700, padding: '1px 4px', borderRadius: 4,
                            background: 'rgba(59,130,246,0.1)', color: 'var(--accent-blue)'
                          }}>
                            {p.accessLevel}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRevokePermission(p.type, p.id)}
                            style={{
                              background: 'transparent', border: 'none', color: '#ef4444',
                              cursor: 'pointer', padding: 0, fontSize: '0.7rem', fontWeight: 600
                            }}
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

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Permission Level</label>
              <select
                className="form-input"
                value={modalAccessLevel}
                onChange={e => setModalAccessLevel(e.target.value)}
                style={{ width: '100%', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
              >
                <option value="READ">Read</option>
                <option value="WRITE">Write</option>
                <option value="FULL">Full Access</option>
              </select>
            </div>

            {modalError && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: 12 }}>{modalError}</div>}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px' }}
                onClick={() => setShowPermissionsModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px' }}
                onClick={handleSavePermissions} disabled={modalSaving}>
                {modalSaving ? 'Saving...' : 'Apply Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Storage Limit Modal */}
      {editingLimitMember && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          fontFamily: 'Inter, system-ui, sans-serif'
        }} onClick={() => setEditingLimitMember(null)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 14, padding: 28, width: 380
          }}>
            <h3 style={{ fontWeight: 700, marginBottom: 4 }}>Edit Storage Limit</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16 }}>
              Set storage limit for <strong>{editingLimitMember.name || editingLimitMember.email}</strong>.
            </p>

            <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Storage Limit (GB)</label>
            <input
              className="form-input"
              type="number"
              step="0.1"
              placeholder="e.g. 5 (Leave empty for unlimited)"
              value={limitInputGB}
              onChange={e => setLimitInputGB(e.target.value)}
              style={{ marginBottom: 16 }}
            />

            {limitError && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: 12 }}>{limitError}</div>}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px' }}
                onClick={() => setEditingLimitMember(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px' }}
                onClick={handleSaveStorageLimit} disabled={savingLimit}>
                {savingLimit ? 'Saving...' : 'Save Limit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Workspace Modal */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60,
          fontFamily: 'Inter, system-ui, sans-serif'
        }} onClick={() => !deleteLoading && setShowDeleteModal(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 14, padding: 28, width: 400
          }}>
            <h3 style={{ fontWeight: 700, marginBottom: 8, color: '#ef4444' }}>Delete Workspace</h3>
            
            {deleteStep === 'request' ? (
              <>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: 16 }}>
                  Are you absolutely sure you want to delete the workspace <strong>{workspace.name}</strong>?
                </p>
                <div style={{
                  background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: 10, padding: 12, marginBottom: 20, fontSize: '0.8rem', color: '#fca5a5', lineHeight: 1.4
                }}>
                  ⚠️ <strong>Warning:</strong> This action is permanent. All devices, files, and members associated with this workspace will be deleted or disconnected immediately.
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 20 }}>
                  To proceed, click "Send Code" below. A 6-digit security code will be sent to your email to confirm the deletion.
                </p>

                {deleteError && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: 12 }}>{deleteError}</div>}

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px' }}
                    onClick={() => setShowDeleteModal(false)} disabled={deleteLoading}>Cancel</button>
                  <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', background: '#ef4444', borderColor: '#ef4444' }}
                    onClick={handleRequestDeleteCode} disabled={deleteLoading}>
                    {deleteLoading ? 'Sending...' : 'Send Code'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: 16 }}>
                  A verification code has been sent to your email. Enter the 6-digit code below to confirm deletion.
                </p>
                
                <input
                  className="form-input"
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={deleteCode}
                  onChange={e => setDeleteCode(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleConfirmDeleteWorkspace()}
                  style={{ marginBottom: 16, textAlign: 'center', letterSpacing: 4, fontSize: '1.2rem', fontWeight: 'bold' }}
                />

                {deleteError && <div style={{ color: '#ef4444', fontSize: '0.78rem', marginBottom: 12 }}>{deleteError}</div>}

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                  <button 
                    type="button"
                    onClick={handleRequestDeleteCode}
                    disabled={deleteLoading}
                    style={{
                      background: 'transparent', border: 'none', color: 'var(--text-muted)',
                      cursor: 'pointer', fontSize: '0.75rem', textDecoration: 'underline', marginRight: 'auto', padding: 0
                    }}
                  >
                    Resend Code
                  </button>
                  <button className="btn btn-outline" style={{ width: 'auto', padding: '8px 14px' }}
                    onClick={() => setDeleteStep('request')} disabled={deleteLoading}>Back</button>
                  <button className="btn btn-primary" style={{ width: 'auto', padding: '8px 14px', background: '#ef4444', borderColor: '#ef4444' }}
                    onClick={handleConfirmDeleteWorkspace} disabled={deleteLoading || deleteCode.length !== 6}>
                    {deleteLoading ? 'Confirm Delete' : 'Confirm Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Inline keyframes for pulse dot */}
      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import CreateWorkspaceModal from '../components/ui/CreateWorkspaceModal.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

// ── Icons ──────────────────────────────────────────────────────────────────
const CloudIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
  </svg>
);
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
const LogOutIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" x2="9" y1="12" y2="12"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>
  </svg>
);
const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);
const CircleIcon = ({ online }) => (
  <svg viewBox="0 0 10 10" width="10" height="10">
    <circle cx="5" cy="5" r="4" fill={online ? '#10B981' : '#64748B'}/>
  </svg>
);
const ArrowRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
    <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
  </svg>
);

// ── Helpers ────────────────────────────────────────────────────────────────
function getInitials(user) {
  if (!user) return 'U';
  if (user.name)  return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  if (user.email) return user.email[0].toUpperCase();
  return 'U';
}
function getDisplayName(user) {
  return user?.name || user?.username || user?.email || 'User';
}

// ── Sidebar ────────────────────────────────────────────────────────────────
function Sidebar({ active }) {
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const navItems = [
    { label: 'Dashboard',    path: '/dashboard',          icon: <CloudIcon /> },
    { label: 'Workspaces',   path: '/workspaces',         icon: <FolderIcon /> },
    { label: 'Devices',      path: '/devices',            icon: <ServerIcon /> },
    { label: 'Members',      path: '/members',            icon: <UsersIcon /> },
    { label: 'Shared', path: '/shared',           icon: <CloudIcon /> },
    { label: 'Settings',     path: '/settings',           icon: <SettingsIcon /> },
  ];

  return (
    <aside style={{
      width: 240, flexShrink: 0,
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border-default)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
    }}>
      {/* Brand */}
      <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--border-default)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'var(--gradient-brand)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <CloudIcon />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>MSPK Cloud</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Storage Platform</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 12px' }}>
        {navItems.map(item => (
          <Link
            key={item.path}
            to={item.path}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8,
              marginBottom: 2,
              textDecoration: 'none',
              fontSize: '0.875rem', fontWeight: 500,
              color: active === item.path ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: active === item.path ? 'rgba(59,130,246,0.12)' : 'transparent',
              border: active === item.path ? '1px solid rgba(59,130,246,0.2)' : '1px solid transparent',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {item.icon}
            </span>
            {item.label}
          </Link>
        ))}
      </nav>

      {/* User + Logout */}
      <div style={{ padding: '12px', borderTop: '1px solid var(--border-default)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--gradient-brand)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.75rem', fontWeight: 700, color: 'white', flexShrink: 0,
          }}>{getInitials(user)}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', truncate: true, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {getDisplayName(user)}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={toggleTheme}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '8px', borderRadius: 8, border: '1px solid var(--border-default)',
              background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.8125rem',
              cursor: 'pointer', transition: 'all 0.2s',
            }}
            title="Toggle Light/Dark Mode"
          >
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
          <button
            id="logout-btn"
            type="button"
            onClick={() => { logout(); navigate('/login', { replace: true }); }}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '8px', borderRadius: 8, border: '1px solid var(--border-default)',
              background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.8125rem',
              cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            <LogOutIcon />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loadingWs, setLoadingWs]   = useState(true);
  const [onlineDevices, setOnlineDevices] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchWorkspaces = () => {
    setLoadingWs(true);
    workspacesApi.getAll()
      .then(async res => {
        const wsList = res.data?.data ?? [];
        setWorkspaces(wsList);
        
        // Fetch devices for all workspaces to tally online count
        let onlineCount = 0;
        try {
          const devicePromises = wsList.map(ws => devicesApi.getByWorkspace(ws.id));
          const results = await Promise.all(devicePromises);
          results.forEach(deviceRes => {
            const devices = deviceRes.data?.data || [];
            onlineCount += devices.filter(d => d.status === 'ONLINE').length;
          });
        } catch (e) {
          console.error("Failed to load device stats", e);
        }
        setOnlineDevices(onlineCount);
      })
      .catch(() => setWorkspaces([]))
      .finally(() => setLoadingWs(false));
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleWorkspaceCreated = () => {
    fetchWorkspaces();
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/dashboard" />

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>
        {/* Header */}
        <div style={{ marginBottom: 36 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
            Welcome back, {user?.name?.split(' ')[0] || user?.username || 'there'} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Here's what's happening with your MSPK Cloud Storage.
          </p>
        </div>

        {/* Stats */}
        <div className="stat-grid" style={{ marginBottom: 40 }}>
          {[
            { icon: <FolderIcon />, color: 'blue',   value: loadingWs ? '—' : workspaces.length, label: 'Workspaces' },
            { icon: <ServerIcon />, color: 'purple', value: onlineDevices,                        label: 'Devices Online' },
            { icon: <UsersIcon />,  color: 'cyan',   value: '—',                                  label: 'Total Members' },
          ].map((s, i) => (
            <div className="stat-card" key={i}>
              <div className={`stat-icon ${s.color}`} style={{ width: 40, height: 40 }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Workspaces section */}
        <div style={{ marginBottom: 40 }}>
          <div className="section-header">
            <h2>Workspaces</h2>
            <button 
              type="button" 
              className="btn btn-outline" 
              style={{ width: 'auto', padding: '7px 14px', fontSize: '0.8125rem', gap: 6 }}
              onClick={() => setIsCreateModalOpen(true)}
            >
              <PlusIcon /> New Workspace
            </button>
          </div>

          {loadingWs ? (
            <div style={{ color: 'var(--text-muted)', padding: '32px 0', textAlign: 'center', fontSize: '0.875rem' }}>
              Loading workspaces...
            </div>
          ) : workspaces.length === 0 ? (
            <div className="empty-state">
              <FolderIcon />
              <h3>No workspaces yet</h3>
              <p>Create a workspace to start organizing your self-hosted cloud storage.<br/>Invite members and assign roles after setup.</p>
              <button 
                type="button" 
                className="btn btn-primary" 
                style={{ width: 'fit-content', padding: '8px 16px', gap: 6, margin: '0 auto' }}
                onClick={() => setIsCreateModalOpen(true)}
              >
                <PlusIcon /> Create Workspace
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {workspaces.map(ws => (
                <Link
                  key={ws.id || ws.uuid}
                  to={`/workspaces/${ws.id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="stat-card" style={{ cursor: 'pointer', transition: 'border-color 0.2s, transform 0.2s' }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.transform = ''; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div className="stat-icon blue"><FolderIcon /></div>
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 600, padding: '2px 8px',
                        borderRadius: 20, background: 'rgba(16,185,129,0.12)',
                        color: 'var(--accent-green)', border: '1px solid rgba(16,185,129,0.2)'
                      }}>{ws.status || 'ACTIVE'}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>{ws.name}</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                      {ws.description || 'No description'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        Open <ArrowRightIcon />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Connector download */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(139,92,246,0.08))',
          border: '1px solid rgba(59,130,246,0.15)',
          borderRadius: 16, padding: '24px 28px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24,
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <div className="stat-icon blue" style={{ width: 32, height: 32 }}><ServerIcon /></div>
              <span style={{ fontWeight: 700, fontSize: '1rem' }}>MSPK Connector</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', maxWidth: 480 }}>
              Install the Windows Connector on any PC or server to register it as a storage device.
              Your files stay on your machine — MSPK only handles connectivity.
            </p>
          </div>
          <a
            href="http://localhost:5000/api/connector/download/latest"
            download
            className="btn btn-primary"
            style={{ width: 'auto', padding: '10px 20px', gap: 8, flexShrink: 0, textDecoration: 'none' }}
          >
            <DownloadIcon /> Download Connector
          </a>
        </div>
      </main>

      {/* Modals */}
      <CreateWorkspaceModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onSuccess={handleWorkspaceCreated} 
      />
    </div>
  );
}

export { Sidebar };

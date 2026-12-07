import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { workspacesApi } from '../../api/workspaces.js';
import {
  Sidebar as UISidebar,
  SidebarSection,
  SidebarItem,
  Avatar,
  Badge,
  Button,
  IconButton,
} from '../ui/index.js';

// ── Icons (1.5px stroke) ───────────────────────────────────────────────────
const DashboardIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="7" height="9" x="3" y="3" rx="1"/>
    <rect width="7" height="5" x="14" y="3" rx="1"/>
    <rect width="7" height="9" x="14" y="12" rx="1"/>
    <rect width="7" height="5" x="3" y="16" rx="1"/>
  </svg>
);

const FolderIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);

const DevicesIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="14" x="2" y="3" rx="2"/>
    <line x1="8" x2="16" y1="21" y2="21"/>
    <line x1="12" x2="12" y1="17" y2="21"/>
  </svg>
);

const SharedIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3"/>
    <circle cx="6" cy="12" r="3"/>
    <circle cx="18" cy="19" r="3"/>
    <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
    <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
  </svg>
);

const SettingsIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);

const LogOutIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" x2="9" y1="12" y2="12"/>
  </svg>
);

const SupportIcon = () => (
  <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const CollapseIcon = ({ collapsed }) => (
  <svg className={`w-4 h-4 ui-transition ${collapsed ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="11 17 6 12 11 7"/>
    <polyline points="18 17 13 12 18 7"/>
  </svg>
);

function getDisplayName(user) {
  return user?.name || user?.username || user?.email?.split('@')[0] || 'User';
}

export default function Sidebar({ active, mobileOpen = false, onMobileClose }) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('mystor_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [workspaces, setWorkspaces] = useState([]);
  const [wsExpanded, setWsExpanded] = useState(true);

  useEffect(() => {
    workspacesApi.getAll()
      .then(res => setWorkspaces(res.data?.data || []))
      .catch(() => {});
  }, [location.pathname]);

  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem('mystor_sidebar_collapsed', String(next));
    } catch {}
  };

  const currentPath = active || location.pathname;

  const navGroups = [
    {
      title: 'PLATFORM',
      items: [
        { label: 'Dashboard',  path: '/dashboard',  icon: <DashboardIcon /> },
        { label: 'Workspaces', path: '/workspaces', icon: <FolderIcon />, matchPrefix: '/workspaces' },
        { label: 'Shared',     path: '/shared',     icon: <SharedIcon /> },
      ],
    },
    {
      title: 'INFRASTRUCTURE',
      items: [
        { label: 'Devices',    path: '/devices',    icon: <DevicesIcon /> },
        { label: 'Connector',  path: '/releases',   icon: <DownloadIcon /> },
      ],
    },
    {
      title: 'ACCOUNT',
      items: [
        { label: 'Settings',   path: '/settings',   icon: <SettingsIcon /> },
        { label: 'Support & Feedback', path: '/support', icon: <SupportIcon /> },
      ],
    },
  ];

  const header = (
    <div className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
      <Link to="/dashboard" className="flex items-center gap-2.5 no-underline min-w-0">
        <div className="w-8 h-8 rounded-control flex items-center justify-center shrink-0">
          <img src="/logo.png" alt="MyStor" className="w-full h-full object-contain" />
        </div>
        {!collapsed && (
          <div className="truncate">
            <div className="font-semibold text-[15px] tracking-tight text-primary leading-tight">
              MyStor
            </div>
            <div className="text-[11px] text-muted">
              Cloud Storage
            </div>
          </div>
        )}
      </Link>
      {!collapsed && (
        <IconButton label="Collapse sidebar" size="sm" onClick={toggleSidebar} className="hidden lg:inline-flex">
          <CollapseIcon collapsed={collapsed} />
        </IconButton>
      )}
    </div>
  );

  const footer = collapsed ? (
    <div className="flex flex-col items-center gap-2">
      <Avatar name={getDisplayName(user)} size="md" />
      <IconButton
        label="Expand sidebar"
        size="sm"
        onClick={toggleSidebar}
        className="hidden lg:inline-flex"
      >
        <CollapseIcon collapsed={collapsed} />
      </IconButton>
      <IconButton
        label="Sign Out"
        variant="ghost"
        size="sm"
        onClick={() => { logout(); navigate('/login', { replace: true }); }}
        className="text-pill-danger-text hover:bg-pill-danger-bg"
      >
        <LogOutIcon />
      </IconButton>
    </div>
  ) : (
    <div className="space-y-3">
      <div className="flex items-center gap-3 p-3 rounded-[14px] bg-surface border border-border-default">
        <Avatar name={getDisplayName(user)} size="md" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-[13.5px] text-primary truncate">
            {getDisplayName(user)}
          </div>
          <div className="text-[12px] text-muted truncate">
            {user?.email || 'Connected'}
          </div>
        </div>
      </div>

      <Button
        variant="secondary"
        size="sm"
        className="w-full text-pill-danger-text hover:bg-pill-danger-bg hover:border-danger"
        onClick={() => { logout(); navigate('/login', { replace: true }); }}
      >
        <LogOutIcon />
        <span>Sign out</span>
      </Button>
    </div>
  );

  return (
    <UISidebar
      header={header}
      footer={footer}
      collapsed={collapsed}
      mobileOpen={mobileOpen}
      onMobileClose={onMobileClose}
    >
      {collapsed && (
        <div className="flex justify-center lg:hidden">
          <IconButton label="Expand sidebar" size="sm" onClick={toggleSidebar}>
            <CollapseIcon collapsed={collapsed} />
          </IconButton>
        </div>
      )}

      {navGroups.map((group, gIdx) => (
        <SidebarSection key={gIdx} title={group.title} collapsed={collapsed}>
          <div className="space-y-1">
            {group.items.map((item) => {
              const isActive = item.matchPrefix
                ? currentPath.startsWith(item.matchPrefix) || currentPath === item.path
                : currentPath === item.path;

              if (item.path === '/workspaces' && !collapsed) {
                return (
                  <div key={item.path} className="space-y-1">
                    <SidebarItem
                      onClick={() => setWsExpanded(e => !e)}
                      icon={item.icon}
                      label={item.label}
                      active={isActive}
                      collapsed={collapsed}
                      rightSlot={
                        <span className="text-[10px] opacity-70">{wsExpanded ? '▾' : '▸'}</span>
                      }
                    />

                    {wsExpanded && workspaces.length > 0 && (
                      <div className="pl-3.5 mt-1 space-y-2 border-l border-border-sidebar ml-4">
                        {workspaces.map(ws => {
                          const filesPath = `/workspaces/${ws.id}/files`;
                          const managePath = `/workspaces/${ws.id}`;
                          const isFilesActive = currentPath.startsWith(filesPath);
                          const isManageActive = currentPath === managePath || currentPath.startsWith(`${managePath}/audit`);

                          return (
                            <div key={ws.id} className="space-y-0.5">
                              <div className="flex items-center justify-between gap-2 px-3 py-1 text-[13px] font-semibold text-primary">
                                <span className="truncate" title={ws.name}>
                                  {ws.name}
                                </span>
                                {ws.is_group_only && (
                                  <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                                    Group
                                  </Badge>
                                )}
                              </div>
                              <Link
                                to={filesPath}
                                onClick={onMobileClose}
                                className={`flex items-center gap-2.5 h-9 px-3 rounded-[10px] text-[14px] no-underline ui-transition ${
                                  isFilesActive
                                    ? 'bg-nav-active text-nav-active-text font-semibold'
                                    : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium'
                                }`}
                              >
                                <svg className="w-4 h-4 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                                </svg>
                                <span>Files</span>
                              </Link>
                              <Link
                                to={managePath}
                                onClick={onMobileClose}
                                className={`flex items-center gap-2.5 h-9 px-3 rounded-[10px] text-[14px] no-underline ui-transition ${
                                  isManageActive
                                    ? 'bg-nav-active text-nav-active-text font-semibold'
                                    : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium'
                                }`}
                              >
                                <svg className="w-4 h-4 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                                <span>Manage</span>
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={item.path} onClick={onMobileClose}>
                  <SidebarItem
                    to={item.path}
                    icon={item.icon}
                    label={item.label}
                    active={isActive}
                    collapsed={collapsed}
                  />
                </div>
              );
            })}
          </div>
        </SidebarSection>
      ))}
    </UISidebar>
  );
}

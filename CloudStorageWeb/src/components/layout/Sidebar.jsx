import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { workspacesApi } from '../../api/workspaces.js';
import {
  Sidebar as UISidebar,
  SidebarSection,
  SidebarItem,
  Avatar,
  Badge,
  IconButton,
  BrandLogo,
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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [wsFlyoutOpen, setWsFlyoutOpen] = useState(false);
  const userMenuRef = useRef(null);
  const wsFlyoutRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (wsFlyoutRef.current && !wsFlyoutRef.current.contains(e.target)) {
        setWsFlyoutOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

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
    <div className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
      <Link to="/dashboard" className="no-underline min-w-0">
        <BrandLogo
          size="sm"
          iconOnly={collapsed}
          tagline={collapsed ? undefined : 'Cloud Storage'}
        />
      </Link>
      {!collapsed && (
        <IconButton label="Collapse sidebar" size="sm" onClick={toggleSidebar} className="hidden lg:inline-flex">
          <CollapseIcon collapsed={collapsed} />
        </IconButton>
      )}
    </div>
  );

  const userDropdown = userMenuOpen && (
    <div
      className={`absolute bottom-full mb-2 z-50 bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover py-1.5 min-w-[13rem] ${
        collapsed ? 'left-0' : 'left-0 right-0'
      }`}
    >
      <Link
        to="/settings"
        onClick={() => { setUserMenuOpen(false); onMobileClose?.(); }}
        className="w-full px-3.5 py-2 text-[0.875rem] font-medium text-primary hover:bg-row-hover flex items-center gap-2.5 no-underline ui-transition"
      >
        <SettingsIcon />
        <span>Settings</span>
      </Link>
      <Link
        to="/support"
        onClick={() => { setUserMenuOpen(false); onMobileClose?.(); }}
        className="w-full px-3.5 py-2 text-[0.875rem] font-medium text-primary hover:bg-row-hover flex items-center gap-2.5 no-underline ui-transition"
      >
        <SupportIcon />
        <span>Support & Feedback</span>
      </Link>
      <div className="my-1 border-t border-border-row" />
      <button
        type="button"
        onClick={() => {
          setUserMenuOpen(false);
          logout();
          navigate('/login', { replace: true });
        }}
        className="w-full px-3.5 py-2 text-left text-[0.875rem] font-medium text-danger hover:bg-pill-danger-bg flex items-center gap-2.5 bg-transparent border-none cursor-pointer ui-transition"
      >
        <LogOutIcon />
        <span>Sign out</span>
      </button>
    </div>
  );

  const footer = collapsed ? (
    <div ref={userMenuRef} className="relative flex flex-col items-center gap-2">
      {userDropdown}
      <button
        type="button"
        onClick={() => setUserMenuOpen(o => !o)}
        title={`${getDisplayName(user)} — Account menu`}
        className="p-0.5 rounded-full hover:ring-2 hover:ring-accent/30 bg-transparent border-none cursor-pointer ui-transition"
      >
        <Avatar name={getDisplayName(user)} size="md" />
      </button>
      <IconButton
        label="Expand sidebar"
        size="sm"
        onClick={toggleSidebar}
        className="hidden lg:inline-flex"
      >
        <CollapseIcon collapsed={collapsed} />
      </IconButton>
    </div>
  ) : (
    <div ref={userMenuRef} className="relative">
      {userDropdown}
      <button
        type="button"
        onClick={() => setUserMenuOpen(o => !o)}
        className="w-full flex items-center gap-3 p-2.5 rounded-[0.875rem] bg-surface hover:bg-surface-hover border border-border-default text-left cursor-pointer ui-transition active:scale-[0.99]"
      >
        <Avatar name={getDisplayName(user)} size="md" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-[0.875rem] text-primary truncate">
            {getDisplayName(user)}
          </div>
          <div className="text-[0.75rem] text-muted truncate">
            {user?.email || 'Connected'}
          </div>
        </div>
        <svg className={`w-4 h-4 text-muted shrink-0 ui-transition ${userMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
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

              if (item.path === '/workspaces') {
                if (collapsed) {
                  return (
                    <div key={item.path} ref={wsFlyoutRef} className="relative">
                      <SidebarItem
                        onClick={() => setWsFlyoutOpen(o => !o)}
                        icon={item.icon}
                        label={item.label}
                        active={isActive}
                        collapsed={collapsed}
                      />
                      {wsFlyoutOpen && (
                        <div className="fixed left-[5.25rem] z-50 -mt-10 min-w-[14rem] bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover py-2 px-1.5 space-y-1">
                          <div className="px-2.5 py-1 text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
                            Workspaces
                          </div>
                          {workspaces.length === 0 ? (
                            <div className="px-2.5 py-2 text-[0.8125rem] text-muted">No workspaces</div>
                          ) : (
                            workspaces.map(ws => (
                              <div key={ws.id} className="px-2 py-1.5 rounded-lg hover:bg-subtle space-y-1">
                                <div className="flex items-center gap-2 text-[0.875rem] font-semibold text-primary">
                                  <span className="w-2 h-2 rounded-full bg-success shrink-0" />
                                  <span className="truncate">{ws.name}</span>
                                </div>
                                <div className="flex items-center gap-1.5 pl-4">
                                  <Link
                                    to={`/workspaces/${ws.id}/files`}
                                    onClick={() => { setWsFlyoutOpen(false); onMobileClose?.(); }}
                                    className="px-2 py-1 rounded-md text-[0.8125rem] text-secondary hover:text-primary hover:bg-surface-hover no-underline ui-transition"
                                  >
                                    Files
                                  </Link>
                                  <Link
                                    to={`/workspaces/${ws.id}`}
                                    onClick={() => { setWsFlyoutOpen(false); onMobileClose?.(); }}
                                    className="px-2 py-1 rounded-md text-[0.8125rem] text-secondary hover:text-primary hover:bg-surface-hover no-underline ui-transition"
                                  >
                                    Manage
                                  </Link>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={item.path} className="space-y-1">
                    <SidebarItem
                      onClick={() => setWsExpanded(e => !e)}
                      icon={item.icon}
                      label={item.label}
                      active={isActive}
                      collapsed={collapsed}
                      rightSlot={
                        <svg
                          className={`w-4 h-4 text-muted shrink-0 ui-transition ${wsExpanded ? 'rotate-90' : ''}`}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      }
                    />

                    {workspaces.length > 0 && (
                      <div
                        className={`grid ui-transition ${
                          wsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="pl-3.5 mt-1 space-y-2 border-l border-border-sidebar ml-4">
                            {workspaces.map(ws => {
                              const filesPath = `/workspaces/${ws.id}/files`;
                              const managePath = `/workspaces/${ws.id}`;
                              const isFilesActive = currentPath.startsWith(filesPath);
                              const isManageActive = currentPath === managePath || currentPath.startsWith(`${managePath}/audit`);

                              return (
                                <div key={ws.id} className="space-y-0.5">
                                  <div className="flex items-center justify-between gap-2 px-3 py-1 text-[0.8125rem] font-semibold text-primary">
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                                      <span className="truncate" title={ws.name}>
                                        {ws.name}
                                      </span>
                                    </span>
                                    {ws.is_group_only && (
                                      <Badge variant="info" className="px-1.5 py-0 text-[0.625rem]">
                                        Group
                                      </Badge>
                                    )}
                                  </div>
                                  <Link
                                    to={filesPath}
                                    onClick={onMobileClose}
                                    className={`flex items-center gap-2.5 h-9 px-3 rounded-[0.625rem] text-[0.875rem] no-underline ui-transition hover:translate-x-[2px] active:scale-[0.98] ${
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
                                    className={`flex items-center gap-2.5 h-9 px-3 rounded-[0.625rem] text-[0.875rem] no-underline ui-transition hover:translate-x-[2px] active:scale-[0.98] ${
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
                        </div>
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

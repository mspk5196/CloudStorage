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
  Popover,
  Tooltip,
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
  const [wsExpanded, setWsExpanded] = useState(() => {
    try {
      const saved = sessionStorage.getItem('mystor_ws_expanded');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [wsFilter, setWsFilter] = useState('');
  const [switcherFilter, setSwitcherFilter] = useState('');
  const [selectedWsId, setSelectedWsId] = useState(() => {
    try {
      return localStorage.getItem('mystor_selected_workspace_id') || '';
    } catch {
      return '';
    }
  });
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const match = location.pathname.match(/^\/workspaces\/([^/]+)/);
    if (match && match[1]) {
      setSelectedWsId(match[1]);
      try {
        localStorage.setItem('mystor_selected_workspace_id', match[1]);
      } catch {}
    }
  }, [location.pathname]);

  const selectWorkspace = (ws) => {
    const idStr = String(ws.id);
    setSelectedWsId(idStr);
    try {
      localStorage.setItem('mystor_selected_workspace_id', idStr);
    } catch {}
    navigate(ws.is_group_only ? `/workspaces/${ws.id}` : `/workspaces/${ws.id}/files`);
    onMobileClose?.();
  };

  useEffect(() => {
    if (location.pathname.startsWith('/workspaces/')) {
      setWsExpanded(true);
      try {
        sessionStorage.setItem('mystor_ws_expanded', 'true');
      } catch {}
    }
  }, [location.pathname]);

  const toggleWsExpanded = () => {
    setWsExpanded(prev => {
      const next = !prev;
      try {
        sessionStorage.setItem('mystor_ws_expanded', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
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

  const selectedWs = workspaces.find(w => String(w.id) === String(selectedWsId)) || null;

  const switcherContent = (close) => {
    const list = workspaces.filter(w =>
      (w.name || '').toLowerCase().includes(switcherFilter.trim().toLowerCase())
    );
    return (
      <div className="w-64 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
            Switch Workspace
          </span>
          <span className="text-[0.75rem] text-muted tabular-nums">{workspaces.length}</span>
        </div>
        {workspaces.length > 5 && (
          <input
            type="text"
            value={switcherFilter}
            onChange={(e) => setSwitcherFilter(e.target.value)}
            placeholder="Search workspaces…"
            className="w-full h-8 px-2.5 rounded-lg bg-input border border-border-default text-xs text-primary placeholder:text-muted ui-focus-input"
          />
        )}
        <div className="max-h-60 overflow-y-auto space-y-1">
          {list.length === 0 ? (
            <div className="px-2 py-3 text-center text-xs text-muted">No workspaces found</div>
          ) : (
            list.map(ws => {
              const isSel = selectedWs && String(selectedWs.id) === String(ws.id);
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    close();
                    setSwitcherFilter('');
                    selectWorkspace(ws);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 border cursor-pointer ui-transition ${
                    isSel
                      ? 'bg-accent/[0.12] border-accent/25 text-accent-text font-semibold'
                      : 'bg-transparent border-transparent text-primary hover:bg-row-hover'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-accent-soft text-accent-text text-xs font-bold flex items-center justify-center shrink-0">
                      {(ws.name || 'W')[0].toUpperCase()}
                    </span>
                    <span className="truncate text-[0.875rem]">{ws.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className={`w-2 h-2 rounded-full ${ws.status === 'OFFLINE' ? 'bg-muted' : 'bg-success'}`} />
                    {isSel && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
        <div className="pt-1.5 border-t border-border-row">
          <button
            type="button"
            onClick={() => {
              close();
              navigate('/dashboard?create=1');
              onMobileClose?.();
            }}
            className="w-full px-2.5 py-2 rounded-lg text-left text-[0.8125rem] font-semibold text-accent-text hover:bg-accent-soft bg-transparent border-none cursor-pointer ui-transition flex items-center gap-2"
          >
            <span>+ Create workspace</span>
          </button>
        </div>
      </div>
    );
  };

  const workspaceSwitcher = collapsed ? (
    <Popover
      align="left"
      className="w-full flex justify-center"
      trigger={
        <Tooltip content={selectedWs ? `Workspace: ${selectedWs.name}` : 'Select a workspace'}>
          <button
            type="button"
            aria-label={selectedWs ? `Switch workspace (${selectedWs.name})` : 'Select a workspace'}
            className={`w-11 h-11 mx-auto rounded-control flex items-center justify-center border ui-transition ui-focus-ring cursor-pointer ${
              selectedWs
                ? 'bg-accent-soft border-accent/25 text-accent-text font-bold'
                : 'bg-transparent border-dashed border-border-default text-muted hover:text-primary hover:border-accent/40'
            }`}
          >
            {selectedWs ? (
              <span className="text-sm font-bold">{(selectedWs.name || 'W')[0].toUpperCase()}</span>
            ) : (
              <FolderIcon />
            )}
          </button>
        </Tooltip>
      }
      content={switcherContent}
    />
  ) : (
    <Popover
      align="left"
      className="w-full block"
      trigger={
        selectedWs ? (
          <button
            type="button"
            className="w-full p-2.5 rounded-[0.875rem] bg-surface hover:bg-surface-hover border border-border-default flex items-center justify-between gap-2.5 text-left cursor-pointer ui-transition ui-focus-ring"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent-text font-bold text-sm flex items-center justify-center shrink-0">
                {(selectedWs.name || 'W')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[0.875rem] font-semibold text-primary truncate">
                    {selectedWs.name}
                  </span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${selectedWs.status === 'OFFLINE' ? 'bg-muted' : 'bg-success'}`} />
                </div>
                <div className="text-[0.75rem] text-muted truncate">
                  {selectedWs.is_group_only ? 'Group Access' : (selectedWs.role || 'Active Workspace')}
                </div>
              </div>
            </div>
            <svg className="w-4 h-4 text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="7 15 12 20 17 15" />
              <polyline points="7 9 12 4 17 9" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className="w-full p-2.5 rounded-[0.875rem] bg-transparent hover:bg-surface-hover border border-dashed border-border-default flex items-center justify-between gap-2.5 text-left cursor-pointer ui-transition ui-focus-ring"
          >
            <div className="min-w-0">
              <div className="text-[0.8125rem] font-semibold text-secondary truncate">No workspace selected</div>
              <div className="text-[0.75rem] text-muted truncate">Select a workspace</div>
            </div>
            <svg className="w-4 h-4 text-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )
      }
      content={switcherContent}
    />
  );

  return (
    <UISidebar
      header={header}
      primaryAction={workspaceSwitcher}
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
                const insideWorkspace = currentPath.startsWith('/workspaces/');
                const filteredWorkspaces = workspaces.filter(ws =>
                  (ws.name || '').toLowerCase().includes(wsFilter.trim().toLowerCase())
                );

                if (collapsed) {
                  return (
                    <Popover
                      key={item.path}
                      align="left"
                      className="w-full flex justify-center"
                      trigger={
                        <SidebarItem
                          icon={item.icon}
                          label={item.label}
                          active={currentPath === '/workspaces'}
                          ancestor={insideWorkspace}
                          dot={Boolean(selectedWs)}
                          collapsed={collapsed}
                        />
                      }
                      content={(close) => (
                        <div className="w-60 space-y-1.5">
                          <div className="flex items-center justify-between px-2 py-1">
                            <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
                              Workspaces ({workspaces.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => { close(); navigate('/dashboard?create=1'); onMobileClose?.(); }}
                              title="Create workspace"
                              className="w-6 h-6 rounded-md hover:bg-surface-hover text-secondary hover:text-primary flex items-center justify-center bg-transparent border-none cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          {workspaces.length === 0 ? (
                            <div className="px-2 py-2 text-[0.8125rem] text-muted">No workspaces</div>
                          ) : (
                            <div className="max-h-72 overflow-y-auto space-y-1">
                              {workspaces.map(ws => (
                                <div key={ws.id} className="px-2 py-1.5 rounded-lg hover:bg-subtle space-y-1">
                                  <div className="flex items-center gap-2 text-[0.875rem] font-semibold text-primary">
                                    <span className="w-5 h-5 rounded-md bg-accent-soft text-accent-text text-[0.6875rem] font-bold flex items-center justify-center shrink-0">
                                      {(ws.name || 'W')[0].toUpperCase()}
                                    </span>
                                    <span className="truncate flex-1">{ws.name}</span>
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${ws.status === 'OFFLINE' ? 'bg-muted' : 'bg-success'}`} />
                                  </div>
                                  <div className="flex items-center gap-1.5 pl-7">
                                    <Link
                                      to={`/workspaces/${ws.id}/files`}
                                      onClick={() => { close(); onMobileClose?.(); }}
                                      className="px-2 py-1 rounded-md text-[0.8125rem] text-secondary hover:text-primary hover:bg-surface-hover no-underline ui-transition"
                                    >
                                      Files
                                    </Link>
                                    <Link
                                      to={`/workspaces/${ws.id}`}
                                      onClick={() => { close(); onMobileClose?.(); }}
                                      className="px-2 py-1 rounded-md text-[0.8125rem] text-secondary hover:text-primary hover:bg-surface-hover no-underline ui-transition"
                                    >
                                      Manage
                                    </Link>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    />
                  );
                }

                return (
                  <div key={item.path} className="space-y-1">
                    <div className="group/ws relative">
                      <SidebarItem
                        onClick={toggleWsExpanded}
                        icon={item.icon}
                        label={item.label}
                        active={currentPath === '/workspaces'}
                        ancestor={insideWorkspace}
                        collapsed={collapsed}
                        badge={
                          <Badge variant="neutral" className="tabular-nums text-[0.6875rem] px-1.5 py-0">
                            {workspaces.length}
                          </Badge>
                        }
                        rightSlot={
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              role="button"
                              tabIndex={0}
                              title="Create Workspace"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('/dashboard?create=1');
                                onMobileClose?.();
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  navigate('/dashboard?create=1');
                                  onMobileClose?.();
                                }
                              }}
                              className="opacity-0 group-hover/ws:opacity-100 focus:opacity-100 w-5 h-5 rounded-md hover:bg-surface-hover text-muted hover:text-primary flex items-center justify-center text-sm leading-none ui-transition"
                            >
                              +
                            </span>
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
                          </div>
                        }
                      />
                    </div>

                    {workspaces.length > 0 && (
                      <div
                        className={`grid ui-transition ${
                          wsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          {workspaces.length > 5 && (
                            <div className="pl-5 pr-1 pt-1 pb-1.5">
                              <input
                                type="text"
                                value={wsFilter}
                                onChange={(e) => setWsFilter(e.target.value)}
                                placeholder="Filter workspaces…"
                                className="w-full h-8 px-2.5 rounded-lg bg-input border border-border-default text-xs text-primary placeholder:text-muted ui-focus-input"
                              />
                            </div>
                          )}
                          <div className={`pl-3 mt-1 space-y-1.5 border-l border-border-sidebar ml-4 ${workspaces.length > 5 ? 'max-h-72 overflow-y-auto pr-1' : ''}`}>
                            {filteredWorkspaces.map(ws => {
                              const filesPath = `/workspaces/${ws.id}/files`;
                              const managePath = `/workspaces/${ws.id}`;
                              const trashPath = `/workspaces/${ws.id}/trash`;
                              const progressPath = `/workspaces/${ws.id}/progress`;
                              const isWsActive = currentPath.includes(`/workspaces/${ws.id}`);
                              const isSelectedWs = selectedWs && String(selectedWs.id) === String(ws.id);
                              const isFilesActive = currentPath.startsWith(filesPath);
                              const isManageActive =
                                currentPath === managePath ||
                                currentPath.startsWith(`${managePath}/audit`) ||
                                currentPath.startsWith(trashPath) ||
                                currentPath.startsWith(progressPath);

                              const childLinkCls = (childActive) =>
                                `relative flex items-center gap-2.5 h-9 px-3 rounded-[0.625rem] text-[0.875rem] no-underline ui-transition ui-focus-ring active:scale-[0.98] ${
                                  childActive
                                    ? 'bg-accent/[0.14] text-accent-text font-semibold ring-1 ring-inset ring-accent/20'
                                    : 'text-secondary hover:bg-surface-hover hover:text-primary font-medium hover:translate-x-[2px]'
                                }`;

                              return (
                                <div
                                  key={ws.id}
                                  className={`space-y-0.5 rounded-xl ui-transition ${
                                    isWsActive || isSelectedWs
                                      ? 'bg-accent/[0.08] border border-accent/25 p-1.5'
                                      : 'px-1 py-0.5'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 px-2 py-1 text-[0.8125rem] font-semibold">
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <span className="w-6 h-6 rounded-md bg-accent-soft text-accent-text text-[0.75rem] font-bold flex items-center justify-center shrink-0">
                                        {(ws.name || 'W')[0].toUpperCase()}
                                      </span>
                                      <span
                                        className={`truncate ${isSelectedWs ? 'text-accent-text' : 'text-primary'}`}
                                        title={ws.name}
                                      >
                                        {ws.name}
                                      </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 shrink-0">
                                      {isSelectedWs && (
                                        <span className="inline-flex items-center gap-1 text-[0.625rem] font-semibold text-accent-text uppercase tracking-wider">
                                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="20 6 9 17 4 12" />
                                          </svg>
                                          Selected
                                        </span>
                                      )}
                                      {ws.is_group_only && (
                                        <Badge variant="info" className="px-1.5 py-0 text-[0.625rem]">
                                          Group
                                        </Badge>
                                      )}
                                      <span
                                        title={ws.status || 'Active'}
                                        className={`w-2 h-2 rounded-full ${
                                          ws.status === 'OFFLINE'
                                            ? 'bg-muted'
                                            : ws.status === 'WARNING'
                                            ? 'bg-warning'
                                            : 'bg-success'
                                        }`}
                                      />
                                    </span>
                                  </div>
                                  <div className="pl-2 ml-2 border-l border-border-sidebar/70 space-y-0.5">
                                    <Link
                                      to={filesPath}
                                      onClick={onMobileClose}
                                      aria-current={isFilesActive ? 'page' : undefined}
                                      className={childLinkCls(isFilesActive)}
                                    >
                                      {isFilesActive && (
                                        <span aria-hidden="true" className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-accent" />
                                      )}
                                      <svg className={`w-4 h-4 shrink-0 ${isFilesActive ? 'text-accent-text' : 'opacity-80'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                                      </svg>
                                      <span>Files</span>
                                    </Link>
                                    <Link
                                      to={managePath}
                                      onClick={onMobileClose}
                                      aria-current={isManageActive ? 'page' : undefined}
                                      className={childLinkCls(isManageActive)}
                                    >
                                      {isManageActive && (
                                        <span aria-hidden="true" className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-accent" />
                                      )}
                                      <svg className={`w-4 h-4 shrink-0 ${isManageActive ? 'text-accent-text' : 'opacity-80'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                                        <circle cx="12" cy="12" r="3" />
                                      </svg>
                                      <span>Manage</span>
                                    </Link>
                                  </div>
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

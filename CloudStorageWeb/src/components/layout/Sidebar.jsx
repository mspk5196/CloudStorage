import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { workspacesApi } from '../../api/workspaces.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const DashboardIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="7" height="9" x="3" y="3" rx="1"/>
    <rect width="7" height="5" x="14" y="3" rx="1"/>
    <rect width="7" height="9" x="14" y="12" rx="1"/>
    <rect width="7" height="5" x="3" y="16" rx="1"/>
  </svg>
);

const FolderIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);

const DevicesIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="14" x="2" y="3" rx="2"/>
    <line x1="8" x2="16" y1="21" y2="21"/>
    <line x1="12" x2="12" y1="17" y2="21"/>
  </svg>
);

const SharedIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3"/>
    <circle cx="6" cy="12" r="3"/>
    <circle cx="18" cy="19" r="3"/>
    <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
    <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
  </svg>
);

const SettingsIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);

const LogOutIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" x2="9" y1="12" y2="12"/>
  </svg>
);

const SupportIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const CollapseIcon = ({ collapsed }) => (
  <svg className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="11 17 6 12 11 7"/>
    <polyline points="18 17 13 12 18 7"/>
  </svg>
);

// ── Helpers ────────────────────────────────────────────────────────────────
function getInitials(user) {
  if (!user) return 'U';
  if (user.name) return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  if (user.username) return user.username.slice(0, 2).toUpperCase();
  if (user.email) return user.email[0].toUpperCase();
  return 'U';
}

function getDisplayName(user) {
  return user?.name || user?.username || user?.email?.split('@')[0] || 'User';
}

export default function Sidebar({ active }) {
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Persist sidebar collapse state in localStorage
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
      ]
    },
    {
      title: 'INFRASTRUCTURE',
      items: [
        { label: 'Devices',    path: '/devices',    icon: <DevicesIcon /> },
        { label: 'Connector',  path: '/releases',   icon: <DownloadIcon /> },
      ]
    },
    {
      title: 'ACCOUNT',
      items: [
        { label: 'Settings',   path: '/settings',   icon: <SettingsIcon /> },
        { label: 'Support & Feedback', path: '/support', icon: <SupportIcon /> },
      ]
    }
  ];

  return (
    <aside
      className={`select-none flex flex-col h-screen sticky top-0 z-50 transition-all duration-300 ease-in-out shrink-0
        bg-white/95 dark:bg-[#0c1322]/95 border-r border-slate-200/80 dark:border-slate-800/80 backdrop-blur-xl
        ${collapsed ? 'w-[76px]' : 'w-64'}`}
    >
      {/* Brand Header */}
      <div className={`h-16 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Link to="/dashboard" className="flex items-center gap-3 no-underline min-w-0">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
            <img src="/logo.png" alt="MyStor" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="font-extrabold text-[1.05rem] tracking-tight text-slate-900 dark:text-white leading-tight">
                MyStor
              </div>
              <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Cloud Storage
              </div>
            </div>
          )}
        </Link>

        {!collapsed && (
          <button
            onClick={toggleSidebar}
            title="Collapse sidebar"
            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors border border-transparent hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
          >
            <CollapseIcon collapsed={collapsed} />
          </button>
        )}
      </div>

      {/* When collapsed, show expand button */}
      {collapsed && (
        <div className="p-2 flex justify-center">
          <button
            onClick={toggleSidebar}
            title="Expand sidebar"
            className="w-full h-7 rounded-lg bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors border border-transparent hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
          >
            <CollapseIcon collapsed={collapsed} />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {navGroups.map((group, gIdx) => (
          <div key={gIdx}>
            {!collapsed && (
              <div className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase px-3 mb-1.5">
                {group.title}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = item.matchPrefix
                  ? currentPath.startsWith(item.matchPrefix) || currentPath === item.path
                  : currentPath === item.path;

                if (item.path === '/workspaces' && !collapsed) {
                  return (
                    <div key={item.path} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setWsExpanded(e => !e)}
                        className={`w-full flex items-center justify-between gap-3 rounded-xl transition-all duration-150 text-sm relative px-3 py-2 cursor-pointer
                          ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold border border-blue-200 dark:border-blue-500/30 shadow-sm shadow-blue-500/5'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 font-medium border border-transparent'
                          }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className={isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="text-[10px] opacity-70">{wsExpanded ? '▾' : '▸'}</span>
                      </button>

                      {wsExpanded && workspaces.length > 0 && (
                        <div className="pl-4 space-y-0.5">
                          {workspaces.map(ws => {
                            const wsActive = currentPath.includes(`/workspaces/${ws.id}`);
                            return (
                              <div
                                key={ws.id}
                                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition ${
                                  wsActive
                                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40'
                                }`}
                              >
                                <Link
                                  to={ws.is_group_only ? `/workspaces/${ws.id}` : `/workspaces/${ws.id}/files`}
                                  className="truncate flex-1 no-underline text-inherit"
                                  title={ws.name}
                                >
                                  {ws.name}
                                </Link>
                                <div className="flex items-center gap-1 shrink-0">
                                  {ws.is_group_only && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-violet-500/15 text-violet-500">
                                      Group
                                    </span>
                                  )}
                                  <Link
                                    to={`/workspaces/${ws.id}/files`}
                                    title="Browse Files"
                                    className="px-1.5 py-0.5 rounded text-[10px] hover:bg-slate-200 dark:hover:bg-slate-700 text-inherit no-underline"
                                  >
                                    Files
                                  </Link>
                                  <Link
                                    to={`/workspaces/${ws.id}`}
                                    title="Manage Workspace & Groups"
                                    className="px-1.5 py-0.5 rounded text-[10px] hover:bg-slate-200 dark:hover:bg-slate-700 text-inherit no-underline"
                                  >
                                    Manage
                                  </Link>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-xl transition-all duration-150 no-underline text-sm relative
                      ${collapsed ? 'justify-center py-2.5 px-0' : 'px-3 py-2'}
                      ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold border border-blue-200 dark:border-blue-500/30 shadow-sm shadow-blue-500/5'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 font-medium border border-transparent'
                      }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-md bg-blue-600 dark:bg-blue-400" />
                    )}
                    <span className={isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}>
                      {item.icon}
                    </span>
                    {!collapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* User Card & Settings */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <div
              title={getDisplayName(user)}
              className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-sm"
            >
              {getInitials(user)}
            </div>

            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors text-sm"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>

            <button
              onClick={() => { logout(); navigate('/login', { replace: true }); }}
              title="Sign Out"
              className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center cursor-pointer transition-colors"
            >
              <LogOutIcon />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/20">
                {getInitials(user)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                  {getDisplayName(user)}
                </div>
                <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                  {user?.email || 'Connected'}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={toggleTheme}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700/60 transition-colors cursor-pointer border border-slate-200/60 dark:border-slate-700/50"
              >
                <span>{theme === 'light' ? '🌙 Dark' : '☀️ Light'}</span>
              </button>

              <button
                onClick={() => { logout(); navigate('/login', { replace: true }); }}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors cursor-pointer border border-red-200 dark:border-red-500/20"
              >
                <LogOutIcon />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

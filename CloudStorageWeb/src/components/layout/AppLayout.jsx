import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  AppShell,
  Topbar,
  PageHeader,
  Breadcrumbs,
  Avatar,
  usePageTitle,
} from '../ui/index.js';

const QUICK_LINKS = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Shared With Me', path: '/shared' },
  { label: 'Devices', path: '/devices' },
  { label: 'Connector Releases', path: '/releases' },
  { label: 'Settings', path: '/settings' },
  { label: 'Support & Feedback', path: '/support' },
];

export function AppLayout({
  active,
  title,
  subtitle,
  icon,
  actions,
  breadcrumbs,
  topbarLeft,
  maxWidth = null,
  children,
}) {
  usePageTitle(title);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [userOpen, setUserOpen] = useState(false);

  const quickRef = useRef(null);
  const quickInputRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickOpen(true);
        setTimeout(() => quickInputRef.current?.focus(), 20);
      } else if (e.key === 'Escape') {
        setQuickOpen(false);
        setUserOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (quickRef.current && !quickRef.current.contains(e.target)) setQuickOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const filteredLinks = QUICK_LINKS.filter((l) =>
    l.label.toLowerCase().includes(quickQuery.trim().toLowerCase())
  );

  const displayName = user?.name || user?.username || user?.email?.split('@')[0] || 'User';

  return (
    <AppShell
      maxWidth={maxWidth}
      sidebar={
        <Sidebar
          active={active}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
      }
      topbar={
        <Topbar
          onMenuClick={() => setMobileOpen(true)}
          left={
            topbarLeft ||
            (breadcrumbs && breadcrumbs.length > 0 ? (
              <Breadcrumbs items={breadcrumbs} />
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[0.9375rem] font-semibold text-primary truncate">{title}</span>
              </div>
            ))
          }
          right={
            <div className="flex items-center gap-2">
              {/* Global Search / Quick Jump (⌘K) */}
              <div ref={quickRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen((o) => !o);
                    setTimeout(() => quickInputRef.current?.focus(), 20);
                  }}
                  className="h-9 px-3 rounded-control bg-subtle hover:bg-surface-hover border border-border-default text-[0.8125rem] text-muted flex items-center gap-3 cursor-pointer ui-transition"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <span>Quick jump…</span>
                  </span>
                  <kbd className="px-1.5 py-0.5 text-[0.6875rem] bg-surface border border-border-default rounded text-muted">
                    ⌘K
                  </kbd>
                </button>
                {quickOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover p-2 z-50">
                    <input
                      ref={quickInputRef}
                      type="text"
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Go to page…"
                      className="w-full h-9 px-3 rounded-lg bg-input border border-border-default text-sm text-primary placeholder:text-muted ui-focus-input mb-1.5"
                    />
                    <div className="max-h-56 overflow-y-auto space-y-0.5">
                      {filteredLinks.map((item) => (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            setQuickOpen(false);
                            setQuickQuery('');
                            navigate(item.path);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-[0.875rem] text-primary hover:bg-row-hover bg-transparent border-none cursor-pointer ui-transition"
                        >
                          {item.label}
                        </button>
                      ))}
                      {filteredLinks.length === 0 && (
                        <div className="px-3 py-2 text-xs text-muted">No matching pages</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div ref={userRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserOpen((o) => !o)}
                  aria-label="Account menu"
                  className="p-0.5 rounded-full hover:ring-2 hover:ring-accent/30 bg-transparent border-none cursor-pointer ui-transition"
                >
                  <Avatar name={displayName} size="sm" />
                </button>
                {userOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-surface border border-border-default rounded-[0.875rem] shadow-card-hover py-1.5 z-50">
                    <div className="px-3.5 py-2 border-b border-border-row">
                      <div className="text-[0.875rem] font-semibold text-primary truncate">{displayName}</div>
                      <div className="text-[0.75rem] text-muted truncate">{user?.email || 'Connected'}</div>
                    </div>
                    <Link
                      to="/settings"
                      onClick={() => setUserOpen(false)}
                      className="block px-3.5 py-2 text-[0.875rem] text-primary hover:bg-row-hover no-underline ui-transition"
                    >
                      Settings
                    </Link>
                    <Link
                      to="/support"
                      onClick={() => setUserOpen(false)}
                      className="block px-3.5 py-2 text-[0.875rem] text-primary hover:bg-row-hover no-underline ui-transition"
                    >
                      Support & Feedback
                    </Link>
                    <div className="my-1 border-t border-border-row" />
                    <button
                      type="button"
                      onClick={() => {
                        setUserOpen(false);
                        logout();
                        navigate('/login', { replace: true });
                      }}
                      className="w-full text-left px-3.5 py-2 text-[0.875rem] font-medium text-danger hover:bg-pill-danger-bg bg-transparent border-none cursor-pointer ui-transition"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          }
        />
      }
    >
      {(title || subtitle || actions) && (
        <PageHeader
          title={title}
          subtitle={subtitle}
          icon={icon}
          actions={actions}
        />
      )}
      {children}
    </AppShell>
  );
}

export { Sidebar };
export default AppLayout;

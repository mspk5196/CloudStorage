import React, { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import { AppShell, Topbar, PageHeader } from '../ui/index.js';

export function AppLayout({
  active,
  title,
  subtitle,
  actions,
  breadcrumbs,
  topbarLeft,
  maxWidth = null,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
            topbarLeft || (
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-primary truncate">{title}</span>
              </div>
            )
          }
        />
      }
    >
      {(title || subtitle || actions || breadcrumbs) && (
        <PageHeader
          title={title}
          subtitle={subtitle}
          breadcrumbs={breadcrumbs}
          actions={actions}
        />
      )}
      {children}
    </AppShell>
  );
}

export { Sidebar };
export default AppLayout;

import React from 'react';
import Sidebar from './Sidebar.jsx';

export default function AppLayout({
  active,
  title,
  subtitle,
  breadcrumbs = [],
  actions,
  children,
  maxWidth = 1440,
}) {
  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#070c18] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Centralized Collapsible Sidebar */}
      <Sidebar active={active} />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto">
        {/* Topbar */}
        <header className="h-16 min-h-16 px-6 sm:px-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0c1322]/80 backdrop-blur-xl sticky top-0 z-40 flex items-center justify-between gap-4">
          {/* Left: Breadcrumbs or Title */}
          <div className="flex items-center gap-3 min-w-0">
            {breadcrumbs.length > 0 ? (
              <nav className="flex items-center gap-2 text-sm">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-slate-400 dark:text-slate-600">/</span>}
                    {crumb.href ? (
                      <a
                        href={crumb.href}
                        className={`transition-colors duration-150 no-underline ${
                          idx === breadcrumbs.length - 1
                            ? 'font-semibold text-slate-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {crumb.label}
                      </a>
                    ) : (
                      <span
                        className={
                          idx === breadcrumbs.length - 1
                            ? 'font-semibold text-slate-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            ) : title ? (
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-none mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {/* Right: Actions & Cloud Live Status */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Live Indicator */}
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              title="Connected to MyStor Cloud"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </div>

            {actions && <div className="flex items-center gap-2.5">{actions}</div>}
          </div>
        </header>

        {/* Content Container */}
        <main
          style={{ maxWidth: maxWidth ? `${maxWidth}px` : '100%' }}
          className="flex-1 p-6 sm:p-8 w-full mx-auto"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export { AppLayout, Sidebar };

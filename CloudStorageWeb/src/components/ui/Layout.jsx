import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle.jsx';
import { IconButton } from './Button.jsx';
import { Tooltip } from './Display.jsx';
import { AppFooter, useScrolled } from './BrandLogo.jsx';

export function Container({ maxWidth = 1400, className = '', children }) {
  return (
    <div
      style={maxWidth ? { maxWidth: `${maxWidth}px` } : undefined}
      className={`w-full mx-auto px-5 sm:px-9 py-7 sm:py-9 space-y-7 ${className}`}
    >
      {children}
    </div>
  );
}

export function Breadcrumbs({ items = [], className = '' }) {
  if (!items || items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-2 text-[0.875rem] flex-wrap ${className}`}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-muted">/</span>}
            {item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className={`ui-transition cursor-pointer bg-transparent border-none p-0 text-[0.875rem] ${
                  isLast ? 'font-semibold text-primary' : 'text-secondary hover:text-primary'
                }`}
              >
                {item.label}
              </button>
            ) : (item.href || item.path) ? (
              <Link
                to={item.href || item.path}
                className={`no-underline ui-transition ${
                  isLast ? 'font-semibold text-primary' : 'text-secondary hover:text-primary'
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-semibold text-primary' : 'text-secondary'}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function PageHeader({ title, subtitle, breadcrumbs = [], icon, actions, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7 ${className}`}>
      <div className="min-w-0 flex items-start gap-3.5">
        {icon && (
          <div className="w-12 h-12 rounded-[0.875rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
        )}
        <div className="min-w-0 space-y-1">
          {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
          {title && (
            <h1 className="text-[1.75rem] sm:text-[2rem] font-bold text-primary tracking-[-0.01em] leading-tight m-0">
              {title}
            </h1>
          )}
          {subtitle && <p className="text-[0.9375rem] text-muted m-0">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function SidebarSection({ title, collapsed = false, children }) {
  return (
    <div className="mt-6 first:mt-0 space-y-1">
      {!collapsed && title && (
        <div className="px-3 mb-2 text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

export function SidebarItem({
  to,
  onClick,
  icon,
  label,
  active = false,
  ancestor = false,
  collapsed = false,
  dot = false,
  badge,
  rightSlot,
}) {
  const baseCls = `group relative flex items-center rounded-control text-[0.9375rem] font-medium ui-transition ui-focus-ring no-underline cursor-pointer active:scale-[0.98] ${
    collapsed
      ? 'w-11 h-11 mx-auto justify-center p-0'
      : 'w-full gap-2.5 h-[2.625rem] px-3 hover:translate-x-[2px]'
  } ${
    active
      ? 'bg-accent/[0.14] text-accent-text font-semibold ring-1 ring-inset ring-accent/20'
      : ancestor
      ? 'text-accent-text font-semibold hover:bg-surface-hover'
      : 'text-secondary hover:text-primary hover:bg-surface-hover'
  }`;

  const content = (
    <>
      {active && (
        <span
          aria-hidden="true"
          className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-accent ui-transition"
        />
      )}
      {icon && (
        <span
          className={`relative shrink-0 flex items-center justify-center ui-transition [&>svg]:w-5 [&>svg]:h-5 ${
            active
              ? 'text-accent-text scale-105'
              : ancestor
              ? 'text-accent-text'
              : 'text-muted group-hover:text-primary'
          }`}
        >
          {icon}
          {collapsed && dot && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent ring-2 ring-sidebar"
            />
          )}
        </span>
      )}
      {!collapsed && (
        <span className="truncate flex-1 text-left whitespace-nowrap ui-transition">
          {label}
        </span>
      )}
      {!collapsed && badge}
      {!collapsed && rightSlot}
    </>
  );

  const el = to ? (
    <Link
      to={to}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={baseCls}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onClick}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={`border-none bg-transparent ${baseCls}`}
    >
      {content}
    </button>
  );

  if (collapsed && label) {
    return (
      <div className="flex justify-center">
        <Tooltip content={label}>{el}</Tooltip>
      </div>
    );
  }

  return el;
}

export function Sidebar({
  header,
  primaryAction,
  footer,
  collapsed = false,
  mobileOpen = false,
  onMobileClose,
  children,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden ui-transition"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col shrink-0 bg-sidebar border-r border-border-sidebar select-none ui-transition ${
          collapsed ? 'w-[76px]' : 'w-[17.5rem]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {header && (
          <div className={`h-[4.5rem] border-b border-border-sidebar flex items-center shrink-0 ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
            {header}
          </div>
        )}

        {primaryAction && (
          <div className={`pt-4 pb-1 shrink-0 ${collapsed ? 'px-2 flex justify-center' : 'px-3.5'}`}>{primaryAction}</div>
        )}

        <div className={`flex-1 overflow-y-auto overflow-x-hidden py-4 ${collapsed ? 'px-0' : 'px-3'}`}>
          {children}
        </div>

        {footer && (
          <div className={`border-t border-border-sidebar shrink-0 ${collapsed ? 'p-2.5 flex justify-center' : 'p-3'}`}>
            {footer}
          </div>
        )}
      </aside>
    </>
  );
}

export function Topbar({ left, right, onMenuClick }) {
  const scrolled = useScrolled(4);
  return (
    <header
      className={`h-[4.5rem] min-h-[4.5rem] px-5 sm:px-8 bg-topbar backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4 ui-transition border-b ${
        scrolled ? 'border-border-topbar shadow-xs' : 'border-border-topbar/60'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {onMenuClick && (
          <IconButton label="Open menu" className="lg:hidden" onClick={onMenuClick}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </IconButton>
        )}
        <div className="min-w-0 flex-1">{left}</div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {right}
        <ThemeToggle />
      </div>
    </header>
  );
}

export function AppShell({ sidebar, topbar, maxWidth = 1400, children }) {
  return (
    <div className="flex min-h-screen text-primary">
      {sidebar}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {topbar}
        <main className="flex-1">
          <Container maxWidth={maxWidth}>{children}</Container>
        </main>
        <AppFooter />
      </div>
    </div>
  );
}

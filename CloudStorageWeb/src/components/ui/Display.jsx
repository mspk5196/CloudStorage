import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';

export function Card({
  children,
  className = '',
  padding = 'p-6 sm:p-7',
  hover = false,
  hoverable = false,
  onClick,
  ...props
}) {
  const isInteractive = hover || hoverable || !!onClick;
  return (
    <div
      onClick={onClick}
      className={`bg-surface border border-border-default rounded-card shadow-card ui-transition ${padding} ${
        isInteractive
          ? 'hover:-translate-y-0.5 hover:shadow-card-hover hover:border-accent/35 cursor-pointer'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatCard({ label, value, helper, hint, icon, badge, className = '' }) {
  const subtext = helper ?? hint;
  return (
    <Card className={`flex flex-col justify-between gap-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[14px] font-medium text-secondary truncate">{label}</p>
          <p className="text-[32px] font-bold leading-tight tracking-[-0.02em] text-primary tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <div className="w-12 h-12 rounded-[14px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="flex items-center justify-between gap-2 pt-1">
          {subtext ? <p className="text-[13.5px] text-muted truncate">{subtext}</p> : <span />}
          {badge}
        </div>
      )}
    </Card>
  );
}

export function FolderCard({ title, subtitle, icon, menu, onClick, className = '' }) {
  return (
    <Card hover onClick={onClick} padding="p-5 sm:p-6" className={`group ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[14px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-primary truncate">{title}</p>
            {subtitle && <p className="text-[13.5px] text-muted truncate mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {menu && (
          <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            {menu}
          </div>
        )}
      </div>
    </Card>
  );
}

const PILL_VARIANTS = {
  success: 'bg-pill-success-bg text-pill-success-text',
  info: 'bg-pill-info-bg text-pill-info-text',
  neutral: 'bg-pill-neutral-bg text-pill-neutral-text',
  warning: 'bg-pill-warning-bg text-pill-warning-text',
  danger: 'bg-pill-danger-bg text-pill-danger-text',
};

export function StatusPill({ variant = 'neutral', dot = false, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium leading-none whitespace-nowrap ${
        PILL_VARIANTS[variant] || PILL_VARIANTS.neutral
      } ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Badge({ variant = 'neutral', children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium leading-tight whitespace-nowrap ${
        PILL_VARIANTS[variant] || PILL_VARIANTS.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

const AVATAR_SIZES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-[13px]',
  lg: 'w-11 h-11 text-[15px]',
};

export function Avatar({ name = '', src, size = 'md', className = '' }) {
  const initials = (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`rounded-full object-cover border border-border-default shrink-0 ${AVATAR_SIZES[size] || AVATAR_SIZES.md} ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-accent-soft text-accent-text font-semibold flex items-center justify-center shrink-0 select-none ${
        AVATAR_SIZES[size] || AVATAR_SIZES.md
      } ${className}`}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

export function ProgressBar({ value = 0, max = 100, tone = 'accent', className = '' }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fillClass =
    tone === 'danger'
      ? 'bg-danger'
      : tone === 'warning'
      ? 'bg-warning'
      : tone === 'success'
      ? 'bg-success'
      : 'bg-accent';

  return (
    <div className={`w-full h-1.5 rounded-full bg-subtle overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full ui-transition ${fillClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Tabs({ tabs, items, activeId, value, onChange, className = '' }) {
  const list = tabs?.length ? tabs : items || [];
  const current = activeId ?? value;

  return (
    <div className={`flex items-center gap-1 border-b border-border-default overflow-x-auto ${className}`} role="tablist">
      {list.map((tab) => {
        const key = tab.id ?? tab.value;
        const active = key === current;
        const count = tab.count ?? tab.badge;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(key)}
            className={`relative inline-flex items-center gap-2 px-4 py-3 text-[15px] font-medium whitespace-nowrap ui-transition cursor-pointer border-b-2 -mb-px ${
              active
                ? 'border-accent text-accent-text'
                : 'border-transparent text-secondary hover:text-primary'
            }`}
          >
            {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {count !== undefined && count !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium tabular-nums ${
                  active ? 'bg-accent-soft text-accent-text' : 'bg-subtle text-muted'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedToggle({ options = [], value, onChange, fullWidth = false, className = '' }) {
  return (
    <div
      className={`inline-flex items-center p-1 bg-subtle border border-border-default rounded-control ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      role="group"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange?.(opt.value)}
            aria-label={opt.ariaLabel || opt.label}
            className={`inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[9px] text-[14px] font-medium ui-transition cursor-pointer select-none ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'bg-surface text-primary shadow-xs border border-border-default/60'
                : 'text-secondary hover:text-primary border border-transparent'
            }`}
          >
            {opt.icon && <span className="inline-flex shrink-0">{opt.icon}</span>}
            {opt.label && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className = '' }) {
  return (
    <div className={`min-h-[280px] flex flex-col items-center justify-center text-center px-6 py-12 ${className}`}>
      {icon && (
        <div className="w-14 h-14 rounded-[16px] bg-accent-soft text-accent-text flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      {title && <h3 className="text-[17px] font-semibold text-primary mb-1.5">{title}</h3>}
      {description && <p className="text-[14.5px] text-muted max-w-md mb-6">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-control bg-subtle ${className}`} />;
}

export function Tooltip({ content, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const ref = useRef(null);

  const show = () => {
    if (!content || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const top = rect.top > 40 ? rect.top - 8 : rect.bottom + 8;
    const left = Math.max(8, Math.min(rect.left + rect.width / 2, window.innerWidth - 8));
    setCoords({ top, left, above: rect.top > 40 });
    setOpen(true);
  };

  return (
    <span
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={() => setOpen(false)}
      onFocus={show}
      onBlur={() => setOpen(false)}
      className={`inline-flex ${className}`}
    >
      {children}
      {open &&
        content &&
        createPortal(
          <span
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
            }}
            className="pointer-events-none z-[var(--z-toast)] px-2.5 py-1 rounded-lg bg-primary text-surface text-xs font-medium whitespace-nowrap shadow-card-hover"
          >
            {content}
          </span>,
          document.body
        )}
    </span>
  );
}

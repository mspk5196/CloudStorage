import React, { useEffect, useLayoutEffect, useId, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton } from './Button.jsx';

// ── Scroll Lock Counter (supports nested modals/drawers) ────────────────────
let openOverlayCount = 0;
let savedBodyOverflow = '';

function lockBodyScroll() {
  if (openOverlayCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openOverlayCount += 1;
  return () => {
    openOverlayCount = Math.max(0, openOverlayCount - 1);
    if (openOverlayCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

function useOverlayAccessibility({ shown, onClose, containerRef }) {
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!shown) return;
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const unlock = lockBodyScroll();

    const raf = requestAnimationFrame(() => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(document.activeElement)) {
        const focusable = getFocusableElements(containerRef.current);
        if (focusable.length > 0) {
          focusable[0].focus();
        }
      }
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && containerRef.current) {
        const focusable = getFocusableElements(containerRef.current);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      unlock();
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };
  }, [shown, onClose, containerRef]);
}

// ── Floating Position Helper (getBoundingClientRect + collision) ────────────
function computeFloatingPosition({
  anchorRect,
  menuWidth,
  menuHeight,
  align = 'right',
  offset = 6,
  padding = 8,
}) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const rawLeft = align === 'left' ? anchorRect.left : anchorRect.right - menuWidth;
  const left = Math.max(padding, Math.min(rawLeft, vw - menuWidth - padding));

  const spaceBelow = vh - anchorRect.bottom - offset - padding;
  const spaceAbove = anchorRect.top - offset - padding;

  let top;
  let maxHeight;
  let placement = 'bottom';

  if (menuHeight <= spaceBelow || spaceBelow >= spaceAbove) {
    placement = 'bottom';
    top = anchorRect.bottom + offset;
    if (menuHeight > spaceBelow) {
      maxHeight = Math.max(120, spaceBelow);
    }
  } else {
    placement = 'top';
    const clampedHeight = Math.min(menuHeight, spaceAbove);
    top = Math.max(padding, anchorRect.top - offset - clampedHeight);
    if (menuHeight > spaceAbove) {
      maxHeight = Math.max(120, spaceAbove);
    }
  }

  const originX = align === 'left' ? 'left' : 'right';
  const originY = placement === 'bottom' ? 'top' : 'bottom';

  return {
    top,
    left,
    maxHeight,
    placement,
    transformOrigin: `${originY} ${originX}`,
  };
}

// ── Modal ───────────────────────────────────────────────────────────────────
const MODAL_WIDTHS = {
  sm: '440px',
  md: '560px',
  lg: '720px',
  xl: '920px',
};

export function Modal({
  open,
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  size = 'md',
  maxWidth,
  className = '',
}) {
  const shown = open ?? isOpen ?? false;
  const titleId = useId();
  const panelRef = useRef(null);

  useOverlayAccessibility({ shown, onClose, containerRef: panelRef });

  if (!shown) return null;

  const modalWidth = MODAL_WIDTHS[size] || MODAL_WIDTHS.md;

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        style={
          maxWidth
            ? undefined
            : {
                '--modal-w': modalWidth,
                width: 'min(calc(100vw - 32px), var(--modal-w))',
              }
        }
        className={`${maxWidth ? `w-full ${maxWidth}` : ''} max-sm:!w-full mx-auto max-h-[88vh] flex flex-col bg-surface border border-border-default rounded-t-[24px] sm:rounded-[24px] shadow-card-hover overflow-hidden ui-sheet-up sm:ui-modal-in ${className}`}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-border-default" aria-hidden="true" />
        </div>

        {(title || onClose) && (
          <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-7 pt-4 sm:pt-6 pb-4 border-b border-border-row">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              {icon && (
                <div className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {title && (
                  <h2 id={titleId} className="text-[1.1875rem] font-semibold text-primary leading-snug m-0 truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-[0.875rem] text-muted mt-1 m-0">{subtitle}</p>
                )}
              </div>
            </div>
            {onClose && (
              <IconButton label="Close dialog" variant="ghost" size="sm" onClick={onClose}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </IconButton>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 px-5 sm:px-7 py-5">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 flex items-center justify-end gap-3 flex-wrap px-5 sm:px-7 py-4 border-t border-border-row bg-subtle">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

// ── Drawer ──────────────────────────────────────────────────────────────────
const DRAWER_SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
};

export function Drawer({
  open,
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  side = 'right',
  size = 'md',
  children,
  footer,
  className = '',
}) {
  const shown = open ?? isOpen ?? false;
  const titleId = useId();
  const panelRef = useRef(null);

  useOverlayAccessibility({ shown, onClose, containerRef: panelRef });

  if (!shown) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`h-full w-full ${DRAWER_SIZES[size] || DRAWER_SIZES.md} bg-surface border-border-default shadow-card-hover flex flex-col overflow-hidden ui-drawer-right ${
          side === 'left' ? 'mr-auto border-r' : 'ml-auto border-l'
        } ${className}`}
      >
        {(title || onClose) && (
          <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-border-row bg-subtle">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              {icon && (
                <div className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {subtitle && (
                  <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted mb-0.5 truncate">
                    {subtitle}
                  </div>
                )}
                {title && (
                  <h2 id={titleId} className="text-lg font-semibold text-primary leading-snug m-0 truncate" title={typeof title === 'string' ? title : undefined}>
                    {title}
                  </h2>
                )}
              </div>
            </div>
            {onClose && (
              <IconButton label="Close drawer" variant="ghost" size="sm" onClick={onClose}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </IconButton>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 px-5 sm:px-6 py-5">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 flex items-center justify-end gap-3 flex-wrap px-5 sm:px-6 py-4 border-t border-border-row bg-subtle">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

// ── ConfirmDialog ───────────────────────────────────────────────────────────
export function ConfirmDialog({
  open,
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  message,
  icon,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
}) {
  const shown = open ?? isOpen ?? false;
  const text = description ?? message;

  return (
    <Modal
      open={shown}
      onClose={onClose}
      title={title}
      icon={icon}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} size="md" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[0.9375rem] text-secondary leading-relaxed m-0">{text}</p>
    </Modal>
  );
}

// ── Menu / Dropdown (Portal + Collision Detection + Keyboard + Typeahead) ───
export function Menu({
  trigger,
  open: controlledOpen,
  onOpenChange,
  onClose,
  anchorPoint = null, // { x, y } for right-click context menus
  header = null, // { icon, iconClassName, title, subtitle }
  items = [],
  align = 'right',
  width = 240,
  className = '',
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState({
    top: -9999,
    left: -9999,
    maxHeight: undefined,
    transformOrigin: 'top right',
  });
  const [activeIndex, setActiveIndex] = useState(-1);
  const typeaheadRef = useRef({ query: '', timer: null });

  const setOpen = useCallback(
    (next) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
      if (!next) onClose?.();
    },
    [isControlled, onOpenChange, onClose]
  );

  const actionableIndices = items
    .map((item, idx) => (!item.divider && !item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  const updatePosition = useCallback(() => {
    if (!isOpen || !menuRef.current) return;
    const menuEl = menuRef.current;
    const menuHeight = menuEl.offsetHeight || 260;

    let anchorRect;
    if (anchorPoint) {
      anchorRect = {
        top: anchorPoint.y,
        bottom: anchorPoint.y,
        left: anchorPoint.x,
        right: anchorPoint.x,
      };
    } else if (triggerRef.current) {
      anchorRect = triggerRef.current.getBoundingClientRect();
    } else {
      return;
    }

    const next = computeFloatingPosition({
      anchorRect,
      menuWidth: width,
      menuHeight,
      align: anchorPoint ? 'left' : align,
      offset: anchorPoint ? 2 : 6,
      padding: 8,
    });
    setPos(next);
  }, [isOpen, anchorPoint, align, width]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition, items.length]);

  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(-1);
      return;
    }

    const raf = requestAnimationFrame(() => {
      menuRef.current?.focus();
    });

    const handleOutside = (e) => {
      if (
        menuRef.current?.contains(e.target) ||
        triggerRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      setOpen(false);
    };

    const handleResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, setOpen, updatePosition]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.querySelector('button, [tabindex]')?.focus();
      return;
    }

    if (!actionableIndices.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const cur = actionableIndices.indexOf(activeIndex);
      const next = actionableIndices[(cur + 1) % actionableIndices.length];
      setActiveIndex(next);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const cur = actionableIndices.indexOf(activeIndex);
      const prev = actionableIndices[(cur - 1 + actionableIndices.length) % actionableIndices.length];
      setActiveIndex(prev);
      return;
    }

    if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(actionableIndices[0]);
      return;
    }

    if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(actionableIndices[actionableIndices.length - 1]);
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      if (activeIndex >= 0 && items[activeIndex] && !items[activeIndex].disabled) {
        e.preventDefault();
        const chosen = items[activeIndex];
        setOpen(false);
        chosen.onClick?.();
      }
      return;
    }

    // Typeahead
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const nextQuery = typeaheadRef.current.query + e.key.toLowerCase();
      typeaheadRef.current.query = nextQuery;
      clearTimeout(typeaheadRef.current.timer);
      typeaheadRef.current.timer = setTimeout(() => {
        typeaheadRef.current.query = '';
      }, 500);

      const match = actionableIndices.find((idx) =>
        (items[idx].label || '').toLowerCase().startsWith(nextQuery)
      );
      if (match !== undefined) setActiveIndex(match);
    }
  };

  const menuPortal =
    isOpen &&
    createPortal(
      <div
        ref={menuRef}
        role="menu"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: pos.top,
          left: pos.left,
          width: `${width}px`,
          maxHeight: pos.maxHeight ? `${pos.maxHeight}px` : undefined,
          transformOrigin: pos.transformOrigin,
        }}
        className={`z-[var(--z-menu)] bg-surface border border-border-default rounded-[14px] shadow-card-hover p-[6px] overflow-y-auto outline-none ui-menu-in ${className}`}
      >
        {header && (
          <>
            <div className="flex items-center gap-2.5 px-2.5 py-2 min-w-0">
              {header.icon && (
                <div
                  className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${
                    header.iconClassName || 'bg-accent-soft text-accent-text'
                  }`}
                >
                  {header.icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div
                  className="text-[0.8125rem] font-semibold text-primary truncate"
                  title={header.title}
                >
                  {header.title}
                </div>
                {header.subtitle && (
                  <div className="text-[0.75rem] text-muted truncate tabular-nums">
                    {header.subtitle}
                  </div>
                )}
              </div>
            </div>
            <div className="my-1 border-t border-border-row" />
          </>
        )}

        {items.map((item, idx) =>
          item.divider ? (
            <div key={`div-${idx}`} className="my-1 border-t border-border-row" />
          ) : (
            <button
              key={`item-${idx}`}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => {
                setOpen(false);
                item.onClick?.();
              }}
              className={`w-full h-9 px-2.5 rounded-[8px] text-left text-[0.875rem] font-medium flex items-center justify-between gap-2 ui-transition cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed ${
                item.danger
                  ? activeIndex === idx
                    ? 'bg-pill-danger-bg text-danger'
                    : 'bg-transparent text-danger hover:bg-pill-danger-bg'
                  : activeIndex === idx
                  ? 'bg-row-hover text-primary'
                  : 'bg-transparent text-primary hover:bg-row-hover'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon && (
                  <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0 [&>svg]:w-[18px] [&>svg]:h-[18px] opacity-85">
                    {item.icon}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {item.shortcut && (
                <span className="text-[0.75rem] text-muted shrink-0 font-mono">
                  {item.shortcut}
                </span>
              )}
            </button>
          )
        )}
      </div>,
      document.body
    );

  if (!trigger) return menuPortal;

  return (
    <div ref={triggerRef} className="relative inline-block">
      <div
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!isOpen);
        }}
      >
        {trigger}
      </div>
      {menuPortal}
    </div>
  );
}

export const Dropdown = Menu;

// ── Popover (Portal + Collision Detection) ──────────────────────────────────
export function Popover({ trigger, content, align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const popRef = useRef(null);
  const [pos, setPos] = useState({ top: -9999, left: -9999, transformOrigin: 'top right' });

  const updatePosition = useCallback(() => {
    if (!open || !triggerRef.current || !popRef.current) return;
    const anchorRect = triggerRef.current.getBoundingClientRect();
    const popWidth = popRef.current.offsetWidth || 240;
    const popHeight = popRef.current.offsetHeight || 160;
    const next = computeFloatingPosition({
      anchorRect,
      menuWidth: popWidth,
      menuHeight: popHeight,
      align,
      offset: 8,
      padding: 8,
    });
    setPos(next);
  }, [open, align]);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (popRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => updatePosition();
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, updatePosition]);

  return (
    <div ref={triggerRef} className={`relative inline-block ${className}`}>
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open &&
        createPortal(
          <div
            ref={popRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              transformOrigin: pos.transformOrigin,
            }}
            className="z-[var(--z-menu)] p-4 bg-surface border border-border-default rounded-[16px] shadow-card-hover ui-menu-in"
          >
            {typeof content === 'function' ? content(() => setOpen(false)) : content}
          </div>,
          document.body
        )}
    </div>
  );
}

// ── Toast & ToastContainer ──────────────────────────────────────────────────
const TOAST_TONES = {
  info: 'bg-pill-info-bg text-pill-info-text border-border-default',
  success: 'bg-pill-success-bg text-pill-success-text border-border-default',
  warning: 'bg-pill-warning-bg text-pill-warning-text border-border-default',
  danger: 'bg-pill-danger-bg text-pill-danger-text border-border-default',
};

export function Toast({ variant = 'info', title, message, onClose, className = '' }) {
  return (
    <div
      className={`px-4 py-3.5 rounded-[14px] border shadow-card-hover flex items-start justify-between gap-3 text-[0.90625rem] ${
        TOAST_TONES[variant] || TOAST_TONES.info
      } ${className}`}
    >
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        {message && <div className="text-[0.84375rem] opacity-90">{message}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-current opacity-75 hover:opacity-100 cursor-pointer p-0.5 bg-transparent border-none"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function ToastContainer({ children }) {
  return createPortal(
    <div className="fixed bottom-5 right-5 z-[var(--z-toast)] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none [&>*]:pointer-events-auto">
      {children}
    </div>,
    document.body
  );
}

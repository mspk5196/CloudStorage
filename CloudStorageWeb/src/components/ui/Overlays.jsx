import React, { useEffect, useRef, useState } from 'react';
import { Button, IconButton } from './Button.jsx';

export function Modal({
  open,
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-lg',
  className = '',
}) {
  const shown = open ?? isOpen ?? false;

  useEffect(() => {
    if (!shown) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, onClose]);

  if (!shown) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} bg-surface border border-border-default rounded-modal shadow-card-hover overflow-hidden ui-transition ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-6 sm:pt-7 pb-4 border-b border-border-row">
            <div className="min-w-0">
              {title && <h2 className="text-[20px] font-semibold text-primary leading-snug">{title}</h2>}
              {subtitle && <p className="text-[14px] text-muted mt-1">{subtitle}</p>}
            </div>
            {onClose && (
              <IconButton label="Close" variant="ghost" size="sm" onClick={onClose}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </IconButton>
            )}
          </div>
        )}
        <div className="px-6 sm:px-7 py-5 max-h-[75vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-3 px-6 sm:px-7 py-4 border-t border-border-row bg-subtle">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  message,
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
      maxWidth="max-w-md"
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
      <p className="text-[15px] text-secondary leading-relaxed m-0">{text}</p>
    </Modal>
  );
}

export function Dropdown({ trigger, items = [], align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          className={`absolute z-50 mt-2 min-w-[200px] bg-surface border border-border-default rounded-[14px] shadow-card-hover py-1.5 ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {items.map((item, idx) =>
            item.divider ? (
              <div key={idx} className="my-1.5 border-t border-border-row" />
            ) : (
              <button
                key={idx}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`w-full px-4 py-2.5 text-left text-[14px] font-medium flex items-center gap-2.5 hover:bg-row-hover ui-transition cursor-pointer disabled:opacity-50 ${
                  item.danger ? 'text-danger' : 'text-primary'
                }`}
              >
                {item.icon && <span className="inline-flex shrink-0">{item.icon}</span>}
                <span>{item.label}</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function Popover({ trigger, content, align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          className={`absolute z-50 mt-2 p-4 bg-surface border border-border-default rounded-[16px] shadow-card-hover ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {typeof content === 'function' ? content(() => setOpen(false)) : content}
        </div>
      )}
    </div>
  );
}

const TOAST_TONES = {
  info: 'bg-pill-info-bg text-pill-info-text border-border-default',
  success: 'bg-pill-success-bg text-pill-success-text border-border-default',
  warning: 'bg-pill-warning-bg text-pill-warning-text border-border-default',
  danger: 'bg-pill-danger-bg text-pill-danger-text border-border-default',
};

export function Toast({ variant = 'info', title, message, onClose, className = '' }) {
  return (
    <div
      className={`px-4 py-3.5 rounded-[14px] border shadow-card-hover flex items-start justify-between gap-3 text-[14.5px] ${
        TOAST_TONES[variant] || TOAST_TONES.info
      } ${className}`}
    >
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        {message && <div className="text-[13.5px] opacity-90">{message}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-current opacity-75 hover:opacity-100 cursor-pointer p-0.5"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function ToastContainer({ children }) {
  return <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full">{children}</div>;
}

import React from 'react';

const VARIANT_CLASSES = {
  primary: 'ui-btn-primary text-white border border-transparent',
  secondary: 'bg-surface hover:bg-surface-hover text-primary border border-border-default',
  ghost: 'bg-transparent hover:bg-surface-hover text-secondary hover:text-primary border border-transparent',
  danger: 'bg-pill-danger-bg hover:opacity-90 text-pill-danger-text border border-transparent',
  'danger-outline': 'bg-surface hover:bg-pill-danger-bg text-pill-danger-text border border-border-default',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-[13.5px] rounded-[10px] gap-1.5',
  md: 'h-11 px-5 text-[15px] rounded-control gap-2',
  lg: 'h-12 px-6 text-[15px] rounded-control gap-2',
  xl: 'h-[52px] px-7 text-base rounded-[14px] gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  children,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-medium ui-transition ui-focus-ring active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer whitespace-nowrap select-none ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
      {children}
    </button>
  );
}

const ICON_BTN_SIZES = {
  sm: 'w-9 h-9 rounded-[10px]',
  md: 'w-10 h-10 rounded-lg',
  lg: 'w-11 h-11 rounded-control',
};

const ICON_BTN_VARIANTS = {
  ghost: 'bg-transparent hover:bg-surface-hover text-secondary hover:text-primary border border-transparent',
  secondary: 'bg-surface hover:bg-surface-hover text-secondary hover:text-primary border border-border-default',
  danger: 'bg-transparent hover:bg-pill-danger-bg text-secondary hover:text-pill-danger-text border border-transparent',
};

export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center ui-transition ui-focus-ring active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 ${ICON_BTN_SIZES[size] || ICON_BTN_SIZES.md} ${ICON_BTN_VARIANTS[variant] || ICON_BTN_VARIANTS.ghost} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

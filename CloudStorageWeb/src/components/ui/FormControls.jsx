import React, { useEffect, useRef } from 'react';

const CONTROL_BASE =
  'w-full bg-input text-primary placeholder:text-muted border ui-transition ui-focus-input disabled:opacity-50 disabled:cursor-not-allowed';

function stateBorder(error, success) {
  if (error) return 'border-danger focus:border-danger';
  if (success) return 'border-success focus:border-success';
  return 'border-border-default';
}

export function FormField({ label, hint, error, success, required, htmlFor, children, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[13.5px] font-medium text-primary">
          {label}
          {required && <span className="text-danger ml-1">*</span>}
        </label>
      )}
      {children}
      {error && <p className="text-[13px] text-danger">{error}</p>}
      {!error && success && <p className="text-[13px] text-success">{success}</p>}
      {!error && !success && hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

export const Input = React.forwardRef(function Input(
  {
    error,
    success,
    leftIcon,
    rightElement,
    className = '',
    wrapperClassName = '',
    ...props
  },
  ref
) {
  if (leftIcon || rightElement) {
    return (
      <div className={`relative flex items-center ${wrapperClassName}`}>
        {leftIcon && (
          <span className="absolute left-4 text-muted pointer-events-none inline-flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          className={`${CONTROL_BASE} h-11 rounded-control text-base ${leftIcon ? 'pl-11' : 'px-4'} ${rightElement ? 'pr-12' : 'pr-4'} ${stateBorder(error, success)} ${className}`}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-3 inline-flex items-center">
            {rightElement}
          </span>
        )}
      </div>
    );
  }

  return (
    <input
      ref={ref}
      className={`${CONTROL_BASE} h-11 px-4 rounded-control text-base ${stateBorder(error, success)} ${className}`}
      {...props}
    />
  );
});

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  shortcut,
  pill = false,
  className = '',
  inputClassName = '',
  ...props
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <svg
        className="w-[18px] h-[18px] text-muted absolute left-3.5 pointer-events-none"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${CONTROL_BASE} h-11 pl-10 ${shortcut ? 'pr-14' : 'pr-4'} ${pill ? 'rounded-full' : 'rounded-[14px]'} text-[15px] border-border-default ${inputClassName}`}
        {...props}
      />
      {shortcut && !value && (
        <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-medium text-muted bg-subtle border border-border-default rounded-md absolute right-3 pointer-events-none">
          {shortcut}
        </kbd>
      )}
    </div>
  );
}

export function Select({ error, success, children, className = '', ...props }) {
  return (
    <select
      className={`${CONTROL_BASE} h-11 px-4 rounded-control text-base cursor-pointer ${stateBorder(error, success)} ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ error, success, rows = 3, className = '', ...props }) {
  return (
    <textarea
      rows={rows}
      className={`${CONTROL_BASE} px-4 py-3 rounded-control text-base resize-y ${stateBorder(error, success)} ${className}`}
      {...props}
    />
  );
}

export function DatePicker({ error, success, className = '', ...props }) {
  return (
    <input
      type="date"
      className={`${CONTROL_BASE} h-11 px-4 rounded-control text-base ${stateBorder(error, success)} ${className}`}
      {...props}
    />
  );
}

export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  disabled = false,
  className = '',
  ...props
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = Boolean(indeterminate && !checked);
    }
  }, [indeterminate, checked]);

  const isFilled = Boolean(checked || indeterminate);

  return (
    <label
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <span className="relative inline-flex items-center justify-center w-9 h-9 -m-[9px] shrink-0">
        <input
          ref={inputRef}
          type="checkbox"
          checked={!!checked}
          onChange={onChange}
          disabled={disabled}
          className={`peer appearance-none w-[18px] h-[18px] rounded-[6px] border-[1.5px] ui-transition cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/25 disabled:cursor-not-allowed ${
            isFilled
              ? 'bg-accent border-accent'
              : 'bg-surface border-[var(--border-strong)] hover:border-accent'
          }`}
          {...props}
        />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white">
          {checked ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform duration-120 scale-100"
            >
              <polyline points="2.5 7.5 5.5 10.5 11.5 3.5" />
            </svg>
          ) : indeterminate ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="transition-transform duration-120 scale-100"
            >
              <line x1="3" y1="7" x2="11" y2="7" />
            </svg>
          ) : null}
        </span>
      </span>
      {label && <span className="text-[14.5px] text-primary">{label}</span>}
    </label>
  );
}

export function Radio({ checked, onChange, label, name, value, disabled = false, className = '', ...props }) {
  return (
    <label className={`inline-flex items-center gap-2.5 select-none ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={!!checked}
        onChange={onChange}
        disabled={disabled}
        className="w-[18px] h-[18px] border border-border-default accent-accent cursor-pointer ui-transition"
        {...props}
      />
      {label && <span className="text-[14.5px] text-primary">{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled = false, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`inline-flex items-center gap-3 select-none ui-focus-ring rounded-full ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border ui-transition ${
          checked
            ? 'bg-accent border-accent'
            : 'bg-subtle border-border-default'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs ui-transition ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
      {label && <span className="text-[14.5px] text-primary">{label}</span>}
    </button>
  );
}

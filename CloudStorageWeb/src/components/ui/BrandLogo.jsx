import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './Button.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { StatusPill } from './Display.jsx';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · MyStor` : 'MyStor — Private Distributed Storage';
  }, [title]);
}

export function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

const LOGO_SIZES = {
  sm: { img: 'w-7 h-7 rounded-lg', text: 'text-base', gap: 'gap-2' },
  md: { img: 'w-9 h-9 rounded-control', text: 'text-lg', gap: 'gap-2.5' },
  lg: { img: 'w-11 h-11 rounded-[0.875rem]', text: 'text-xl', gap: 'gap-3' },
};

export function BrandLogo({
  size = 'md',
  iconOnly = false,
  tagline,
  badge,
  className = '',
}) {
  const cfg = LOGO_SIZES[size] || LOGO_SIZES.md;
  return (
    <span className={`inline-flex items-center ${cfg.gap} shrink-0 select-none ${className}`}>
      <img
        src="/logo.png"
        alt="MyStor"
        className={`${cfg.img} object-contain shrink-0`}
      />
      {!iconOnly && (
        <span className="min-w-0 flex flex-col">
          <span className={`font-bold tracking-tight text-primary leading-none inline-flex items-center gap-2 ${cfg.text}`}>
            <span>MyStor</span>
            {badge}
          </span>
          {tagline && (
            <span className="text-[0.75rem] text-muted leading-none mt-1 truncate">
              {tagline}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export function PublicHeader({
  isAuthenticated = false,
  onSignIn,
  onSignUp,
  onDashboard,
}) {
  const scrolled = useScrolled(8);

  return (
    <header
      className={`sticky top-0 z-40 bg-topbar backdrop-blur-md ui-transition border-b ${
        scrolled ? 'border-border-topbar shadow-xs' : 'border-transparent'
      }`}
    >
      <div className="max-w-[78rem] mx-auto px-5 sm:px-8 h-[4.5rem] flex items-center justify-between gap-4">
        <Link to="/" className="no-underline">
          <BrandLogo
            size="md"
            tagline="Private Distributed Storage"
            badge={<StatusPill variant="info" className="text-[0.6875rem] px-2 py-0.5">Cloud</StatusPill>}
          />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-[0.9375rem] font-medium text-secondary">
          <a href="/#features" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Features
          </a>
          <a href="/#how-it-works" className="hover:text-accent-text ui-transition no-underline text-inherit">
            How It Works
          </a>
          <a href="/#architecture" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Architecture
          </a>
          <Link to="/releases" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Downloads
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />
          {isAuthenticated ? (
            <Button size="md" onClick={onDashboard}>
              Go to Dashboard →
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="md"
                onClick={onSignIn}
                className="hidden sm:inline-flex"
              >
                Sign In
              </Button>
              <Button size="md" onClick={onSignUp}>
                Get Started Free
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border-default bg-surface/60 backdrop-blur-xs mt-auto">
      <div className="max-w-[78rem] mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <Link to="/" className="no-underline inline-flex">
            <BrandLogo size="sm" tagline="Private encrypted storage on your own hardware." />
          </Link>
          <p className="text-[0.8125rem] text-muted m-0">
            MyStor · Developed by{' '}
            <a
              href="https://mspkapps.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-text hover:underline no-underline font-medium"
            >
              MSPK Apps
            </a>{' '}
            · © {year}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.875rem] font-medium text-secondary">
          <a href="/#features" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Features
          </a>
          <Link to="/releases" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Downloads
          </Link>
          <Link to="/feedback" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Support
          </Link>
          <Link to="/privacy" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-accent-text ui-transition no-underline text-inherit">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function AppFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="h-10 min-h-10 px-6 sm:px-10 border-t border-border-row bg-surface/40 flex items-center justify-between gap-4 text-[0.8125rem] text-muted shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <img src="/logo.png" alt="MyStor" className="w-4 h-4 rounded-xs object-contain shrink-0" />
        <span className="truncate">
          MyStor · Developed by{' '}
          <a
            href="https://mspkapps.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-text hover:underline no-underline font-medium"
          >
            MSPK Apps
          </a>
        </span>
      </div>
      <span className="tabular-nums shrink-0">© {year}</span>
    </footer>
  );
}

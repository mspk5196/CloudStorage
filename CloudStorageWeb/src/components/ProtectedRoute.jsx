import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from './ui/index.js';
import LandingPage from '../pages/LandingPage.jsx';

/**
 * Wraps protected routes. Renders LandingPage with AuthModal open if no valid session,
 * preserving the originally requested URL so we return there after login.
 */
export default function ProtectedRoute({ children }) {
  const { token, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <BrandLogo size="lg" iconOnly className="mx-auto" />
          <div className="w-8 h-8 border-[3px] border-border-default border-t-accent rounded-full animate-spin mx-auto" />
          <p className="text-secondary text-sm m-0">Loading MyStor…</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <LandingPage
        initialAuthTab="signin"
        redirectTo={`${location.pathname}${location.search || ''}`}
      />
    );
  }

  return children;
}

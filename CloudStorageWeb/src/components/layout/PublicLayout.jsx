import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAuthModal } from '../../context/AuthModalContext.jsx';
import { PublicHeader, PublicFooter, usePageTitle } from '../ui/index.js';

export function PublicLayout({ title, children }) {
  usePageTitle(title);
  const { token } = useAuth();
  const { openAuthModal } = useAuthModal();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col text-primary font-sans overflow-x-hidden">
      <PublicHeader
        isAuthenticated={!!token}
        onSignIn={() => openAuthModal({ tab: 'signin' })}
        onSignUp={() => openAuthModal({ tab: 'signup' })}
        onDashboard={() => navigate('/dashboard')}
      />
      <main className="flex-1 flex flex-col">{children}</main>
      <PublicFooter />
    </div>
  );
}

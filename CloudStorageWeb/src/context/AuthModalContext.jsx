import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import AuthModal from '../components/AuthModal.jsx';

const AuthModalContext = createContext(null);

export function AuthModalProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    tab: 'signin',
    redirectTo: null,
  });
  const triggerRef = useRef(null);

  const openAuthModal = useCallback((opts = {}) => {
    if (document.activeElement instanceof HTMLElement) {
      triggerRef.current = document.activeElement;
    }
    setState({
      open: true,
      tab: opts.tab === 'signup' ? 'signup' : 'signin',
      redirectTo: opts.redirectTo ?? null,
    });
  }, []);

  const closeAuthModal = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
    requestAnimationFrame(() => {
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
      triggerRef.current = null;
    });
  }, []);

  const setTab = useCallback((tab) => {
    setState((prev) => ({ ...prev, tab }));
  }, []);

  return (
    <AuthModalContext.Provider value={{ ...state, openAuthModal, closeAuthModal, setTab }}>
      {children}
      <AuthModal
        open={state.open}
        tab={state.tab}
        redirectTo={state.redirectTo}
        onTabChange={setTab}
        onClose={closeAuthModal}
      />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error('useAuthModal must be used within AuthModalProvider');
  }
  return ctx;
}

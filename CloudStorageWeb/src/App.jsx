import { Routes, Route } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthModalProvider } from './context/AuthModalContext.jsx';
import ProtectedRoute         from './components/ProtectedRoute.jsx';
import VerifyEmailPage        from './pages/VerifyEmailPage.jsx';
import ForgotPasswordPage     from './pages/ForgotPasswordPage.jsx';
import DashboardPage          from './pages/DashboardPage.jsx';
import SettingsPage           from './pages/SettingsPage.jsx';
import DevicesPage            from './pages/DevicesPage.jsx';
import WorkspacePage          from './pages/WorkspacePage.jsx';
import FileBrowserPage        from './pages/FileBrowserPage.jsx';
import TrashPage              from './pages/TrashPage.jsx';
import ProgressPage           from './pages/ProgressPage.jsx';
import TransferWidget         from './components/TransferWidget.jsx';
import SharedPage             from './pages/SharedPage.jsx';
import SharedLinkPage         from './pages/SharedLinkPage.jsx';
import VerifyInvitePage       from './pages/VerifyInvitePage.jsx';
import VerifyTransferPage     from './pages/VerifyTransferPage.jsx';
import ReleasePage            from './pages/ReleasePage.jsx';
import LandingPage            from './pages/LandingPage.jsx';
import FeedbackPage           from './pages/FeedbackPage.jsx';
import DesignSystemPage       from './pages/DesignSystemPage.jsx';
import LegalPage              from './pages/LegalPage.jsx';
import MfaCallbackPage        from './pages/MfaCallbackPage.jsx';
import NotFoundPage           from './pages/NotFoundPage.jsx';

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <AuthModalProvider>
        <Routes>
          {/* Public landing, releases, legal & auth modal entry routes */}
          <Route path="/"                element={<LandingPage />} />
          <Route path="/releases"        element={<ReleasePage />} />
          <Route path="/download"        element={<ReleasePage />} />
          <Route path="/downloads"       element={<ReleasePage />} />
          <Route path="/login"           element={<LandingPage initialAuthTab="signin" />} />
          <Route path="/register"        element={<LandingPage initialAuthTab="signup" />} />
          <Route path="/signup"          element={<LandingPage initialAuthTab="signup" />} />
          <Route path="/privacy"         element={<LegalPage type="privacy" />} />
          <Route path="/terms"           element={<LegalPage type="terms" />} />
          <Route path="/verify-email"    element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/mfa/callback" element={<MfaCallbackPage />} />
          <Route path="/shared/:type/:shareId" element={<SharedLinkPage />} />
          <Route path="/workspaces/verify-invite" element={<VerifyInvitePage />} />
          <Route path="/workspaces/verify-transfer" element={<VerifyTransferPage />} />
          <Route path="/design-system"   element={<DesignSystemPage />} />

          {/* Protected routes — require valid MSPK JWT */}
          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/settings"  element={<Protected><SettingsPage /></Protected>} />
          <Route path="/devices"   element={<Protected><DevicesPage /></Protected>} />
          <Route path="/support"   element={<Protected><FeedbackPage /></Protected>} />
          <Route path="/feedback"  element={<Protected><FeedbackPage /></Protected>} />

          {/* Workspace detail + file browser */}
          <Route path="/workspaces/:id/progress" element={<Protected><ProgressPage /></Protected>} />
          <Route path="/workspaces/:id/files" element={<Protected><FileBrowserPage /></Protected>} />
          <Route path="/workspaces/:id/trash" element={<Protected><TrashPage /></Protected>} />
          <Route path="/workspaces/:id" element={<Protected><WorkspacePage /></Protected>} />
          <Route path="/workspaces"     element={<Protected><DashboardPage /></Protected>} />
          <Route path="/members"        element={<Protected><DashboardPage /></Protected>} />

          {/* Shared items */}
          <Route path="/shared"         element={<Protected><SharedPage /></Protected>} />

          {/* 404 fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <TransferWidget />
      </AuthModalProvider>
    </GoogleOAuthProvider>
  );
}

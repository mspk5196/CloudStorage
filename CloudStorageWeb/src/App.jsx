import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute         from './components/ProtectedRoute.jsx'
import AuthPage               from './pages/AuthPage.jsx'
import VerifyEmailPage        from './pages/VerifyEmailPage.jsx'
import ForgotPasswordPage     from './pages/ForgotPasswordPage.jsx'
import DashboardPage          from './pages/DashboardPage.jsx'
import SettingsPage           from './pages/SettingsPage.jsx'
import DevicesPage            from './pages/DevicesPage.jsx'
import WorkspacePage          from './pages/WorkspacePage.jsx'
import FileBrowserPage        from './pages/FileBrowserPage.jsx'
import TrashPage              from './pages/TrashPage.jsx'
import ProgressPage           from './pages/ProgressPage.jsx'
import TransferWidget         from './components/TransferWidget.jsx'
import SharedPage             from './pages/SharedPage.jsx'
import SharedLinkPage         from './pages/SharedLinkPage.jsx'
import VerifyInvitePage       from './pages/VerifyInvitePage.jsx'
import ReleasePage            from './pages/ReleasePage.jsx'
import LandingPage            from './pages/LandingPage.jsx'
import FeedbackPage           from './pages/FeedbackPage.jsx'
import DesignSystemPage       from './pages/DesignSystemPage.jsx'
import { GoogleOAuthProvider } from '@react-oauth/google';

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID; // Replace with a valid one if needed

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <Routes>
        {/* Public landing & releases */}
        <Route path="/"                element={<LandingPage />} />
        <Route path="/releases"        element={<ReleasePage />} />
        <Route path="/download"        element={<ReleasePage />} />
        <Route path="/login"           element={<AuthPage defaultTab="signin" />} />
        <Route path="/register"        element={<AuthPage defaultTab="signup" />} />
        <Route path="/verify-email"    element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/shared/:type/:shareId" element={<SharedLinkPage />} />
        <Route path="/workspaces/verify-invite" element={<VerifyInvitePage />} />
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

        {/* Default fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TransferWidget />
    </GoogleOAuthProvider>
  )
}

import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute         from './components/ProtectedRoute.jsx'
import LoginPage              from './pages/LoginPage.jsx'
import RegisterPage           from './pages/RegisterPage.jsx'
import VerifyEmailPage        from './pages/VerifyEmailPage.jsx'
import ForgotPasswordPage     from './pages/ForgotPasswordPage.jsx'
import DashboardPage          from './pages/DashboardPage.jsx'
import SettingsPage           from './pages/SettingsPage.jsx'
import DevicesPage            from './pages/DevicesPage.jsx'
import WorkspacePage          from './pages/WorkspacePage.jsx'
import FileBrowserPage        from './pages/FileBrowserPage.jsx'

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/register"        element={<RegisterPage />} />
      <Route path="/verify-email"    element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Protected routes — require valid MSPK JWT */}
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/settings"  element={<Protected><SettingsPage /></Protected>} />
      <Route path="/devices"   element={<Protected><DevicesPage /></Protected>} />

      {/* Workspace detail + file browser */}
      <Route path="/workspaces/:id/files" element={<Protected><FileBrowserPage /></Protected>} />
      <Route path="/workspaces/:id" element={<Protected><WorkspacePage /></Protected>} />
      <Route path="/workspaces"     element={<Protected><DashboardPage /></Protected>} />
      <Route path="/members"        element={<Protected><DashboardPage /></Protected>} />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

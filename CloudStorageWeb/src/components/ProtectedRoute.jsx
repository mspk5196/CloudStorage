import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Wraps protected routes. Redirects to /login if no valid session.
 * Preserves the originally requested URL so we can redirect back after login.
 */
export default function ProtectedRoute({ children }) {
  const { token, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-[3px] border-border-default border-t-accent rounded-full animate-spin mx-auto" />
          <p className="text-secondary text-sm m-0">Loading...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

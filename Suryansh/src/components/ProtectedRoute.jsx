import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Reusable route guard for authenticated and role-restricted pages.
 * Replaces repeated inline ternaries across App.jsx.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="doc-loading" role="status">
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    const fallback = user?.role === "doctor" ? "/doctor-portal" : "/history";
    return <Navigate to={fallback} replace />;
  }

  return children ? children : <Outlet />;
}

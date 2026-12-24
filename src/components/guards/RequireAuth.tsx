import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/auth.js";

export function RequireAuth({
  role,
  children,
}: {
  role?: "BUYER" | "SUPPLIER" | "ADMIN";
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="route-loading">
        <div className="loading-bar-top" />
        <div className="loading-lines" style={{ padding: "60px 4vw" }}>
          <div className="loading-line title" />
          <div className="loading-line medium" />
          <div className="loading-line short" />
        </div>
      </div>
    );
  }

  if (!user) {
    const loginPath = role === "ADMIN" ? "/admin-login" : "/login";
    return <Navigate to={`${loginPath}?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (role && user.role !== role) {
    const redirect =
      user.role === "ADMIN" ? "/admin" : user.role === "SUPPLIER" ? "/dashboard" : "/account";
    return <Navigate to={redirect} replace />;
  }

  return <>{children}</>;
}

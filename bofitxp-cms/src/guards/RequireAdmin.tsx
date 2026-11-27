import { Navigate, Outlet, useLocation } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/useAuth";

// Guard for every CMS page: must be logged in AND role === "admin"
export default function RequireAdmin() {
  const location = useLocation();
  const { isAuthenticated, isAdmin, logout } = useAuth();

  if (!isAuthenticated)
    return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isAdmin)
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-center">
        <h1 className="font-display text-2xl font-semibold">Access denied</h1>
        <p className="text-sm text-muted-foreground">
          Your account doesn't have admin access.
        </p>
        <Button onClick={logout}>Sign out</Button>
      </div>
    );
  return <Outlet />;
}

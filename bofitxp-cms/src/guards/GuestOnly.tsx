import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/features/auth/useAuth";

// Login/Register/Activation are hidden from signed-in admins
export default function GuestOnly() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (isAuthenticated && isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}

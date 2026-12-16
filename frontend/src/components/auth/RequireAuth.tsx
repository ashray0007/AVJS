import { Navigate, Outlet, useLocation } from "react-router-dom";
import { HeartPulse } from "lucide-react";

import { useMe } from "@/hooks/useMe";

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <HeartPulse className="h-10 w-10 animate-pulse text-primary" />
    </div>
  );
}

/** Patient-only routes: redirects to /login (keeping the intended destination) when signed out. */
export function RequireAuth() {
  const { data: user, isLoading, isFetching } = useMe();
  const location = useLocation();
  if (isLoading || (!user && isFetching)) return <Splash />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Outlet context={user} />;
}

/** Admin-only routes: anything but a signed-in admin lands on /admin/login. */
export function RequireAdmin() {
  const { data: user, isLoading, isFetching } = useMe();
  const location = useLocation();
  if (isLoading || (!user && isFetching)) return <Splash />;
  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }
  return <Outlet context={user} />;
}

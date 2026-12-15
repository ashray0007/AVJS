import { NavLink, useNavigate } from "react-router-dom";
import { CalendarPlus, ClipboardList, House, LogOut, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useMe } from "@/hooks/useMe";
import { endSession } from "@/lib/session";
import { cn } from "@/lib/utils";

interface ItemProps {
  to: string;
  icon: LucideIcon;
  label: string;
  testid: string;
  onClick?: () => void;
}

function BottomNavItem({ to, icon: Icon, label, testid, onClick }: ItemProps) {
  const className = cn(
    "flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors",
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className} data-testid={testid}>
        <Icon className="h-5 w-5" />
        <span>{label}</span>
      </button>
    );
  }
  return (
    <NavLink
      to={to}
      className={({ isActive }) => cn(className, isActive && "text-primary")}
      data-testid={testid}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
    </NavLink>
  );
}

export default function BottomNav() {
  const { data: user } = useMe();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await endSession();
    navigate("/");
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      data-testid="bottom-navigation"
    >
      <BottomNavItem to="/" icon={House} label="Home" testid="bottom-nav-home" />
      <BottomNavItem to="/book" icon={CalendarPlus} label="Book" testid="bottom-nav-book" />
      <BottomNavItem to="/my-appointments" icon={ClipboardList} label="Bookings" testid="bottom-nav-bookings" />
      {user ? (
        <BottomNavItem to="/" icon={LogOut} label="Logout" testid="bottom-nav-logout" onClick={handleLogout} />
      ) : (
        <BottomNavItem to="/login" icon={UserRound} label="Login" testid="bottom-nav-login" />
      )}
    </nav>
  );
}

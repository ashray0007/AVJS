import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { HeartPulse, LayoutDashboard, LogOut, Menu, Settings, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { endSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

const NAV_ITEMS: { to: string; label: string; icon: LucideIcon; end?: boolean; testid: string }[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true, testid: "admin-nav-overview" },
  { to: "/admin/patients", label: "Patient Registrations", icon: Users, testid: "admin-nav-patients" },
  { to: "/admin/settings", label: "Camp Settings", icon: Settings, testid: "admin-nav-settings" },
];

function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )
          }
          data-testid={item.testid}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const user = useOutletContext<User>();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await endSession();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 md:flex">
        <Link to="/admin" className="mb-8 flex items-center gap-3" data-testid="admin-brand-link">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sidebar-primary text-primary-foreground">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-heading text-sm font-bold text-sidebar-foreground">
              Sunday Health Camp
            </span>
            <span className="block text-xs text-sidebar-foreground/60">Admin portal</span>
          </span>
        </Link>
        <AdminNavLinks />
        <div className="mt-auto grid gap-3 border-t border-sidebar-border pt-4">
          <p className="truncate px-3 text-xs text-sidebar-foreground/60">
            Signed in as {user?.email ?? user?.full_name ?? "admin"}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            data-testid="admin-logout-button"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className={buttonVariants({ variant: "ghost", size: "icon" })}
              aria-label="Open admin menu"
              data-testid="admin-mobile-menu-button"
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="bg-sidebar text-sidebar-foreground">
              <SheetHeader>
                <SheetTitle className="text-sidebar-foreground">Camp Admin</SheetTitle>
                <SheetDescription className="text-sidebar-foreground/60">
                  Agrawal Vikash Jankalyan Samiti
                </SheetDescription>
              </SheetHeader>
              <AdminNavLinks onNavigate={() => setMenuOpen(false)} />
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                data-testid="admin-mobile-logout-button"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </SheetContent>
          </Sheet>
          <span className="font-heading text-sm font-bold">Sunday Health Camp — Admin</span>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
          <Outlet context={user} />
        </main>
      </div>
    </div>
  );
}

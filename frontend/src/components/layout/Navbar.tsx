import { Link, useNavigate } from "react-router-dom";
import { HeartPulse } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useMe } from "@/hooks/useMe";
import { endSession } from "@/lib/session";

export default function Navbar() {
  const { data: user } = useMe();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await endSession();
    navigate("/");
  };

  return (
    <header className="hidden border-b border-border bg-card md:block">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-3" data-testid="navbar-brand-link">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-heading text-sm font-bold leading-tight">
              Agrawal Vikash Jankalyan Samiti
            </span>
            <span className="block text-xs text-muted-foreground">Free Sunday Health Checkup Camp</span>
          </span>
        </Link>
        <nav className="flex items-center gap-6">
          {!user && (
            <Link
              to="/"
              className="text-sm font-medium text-foreground transition-colors hover:text-primary"
              data-testid="navbar-home-link"
            >
              Home
            </Link>
          )}
          {user && (
            <Link
              to="/my-appointments"
              className="text-sm font-medium text-foreground transition-colors hover:text-primary"
              data-testid="navbar-my-appointments-link"
            >
              My Appointments
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-destructive"
              data-testid="navbar-logout-button"
            >
              Log out
            </button>
          ) : (
            <Link
              to="/login"
              className="text-sm font-medium text-foreground transition-colors hover:text-primary"
              data-testid="navbar-login-link"
            >
              Sign in
            </Link>
          )}
          <Link to="/book" className={buttonVariants({ size: "sm" })} data-testid="navbar-book-cta">
            Book Sunday Appointment
          </Link>
        </nav>
      </div>
    </header>
  );
}
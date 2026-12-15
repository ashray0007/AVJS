import { Link, Outlet } from "react-router-dom";
import { HeartPulse } from "lucide-react";

import BottomNav from "@/components/layout/BottomNav";
import Navbar from "@/components/layout/Navbar";

/** Patient-facing shell: sticky brand bar + nav on mobile, full navbar on desktop. */
export default function PatientLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Link
        to="/"
        className="flex h-14 items-center gap-2.5 border-b border-border bg-card px-4 md:hidden"
        data-testid="mobile-brand-link"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <HeartPulse className="h-5 w-5" />
        </span>
        <span className="font-heading text-sm font-bold leading-tight">
          Agrawal Vikash Jankalyan Samiti
        </span>
      </Link>
      <Navbar />
      <main className="flex-1 pb-24 md:pb-10">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

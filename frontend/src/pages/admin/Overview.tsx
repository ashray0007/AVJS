import { Link, useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, CheckCircle2, ClipboardList, Settings, Users, XCircle } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiGet } from "@/lib/api";
import { formatSunday } from "@/lib/format";
import type { OverviewStats, User } from "@/lib/types";

export default function AdminOverview() {
  const user = useOutletContext<User>();
  const statsQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiGet<OverviewStats>("/admin/overview"),
  });
  const stats = statsQuery.data;

  const cards = [
    { label: "Total Registered Patients", value: stats?.total_patients, icon: Users, testid: "admin-stat-total-patients" },
    { label: "Upcoming Sunday Bookings", value: stats?.upcoming_bookings, icon: CalendarCheck, testid: "admin-stat-upcoming-bookings" },
    { label: "Completed Checkups", value: stats?.completed_checkups, icon: CheckCircle2, testid: "admin-stat-completed-checkups" },
    { label: "Cancelled Bookings", value: stats?.cancelled_bookings, icon: XCircle, testid: "admin-stat-cancelled-bookings" },
  ];

  return (
    <div className="grid gap-8">
      <div className="grid gap-1">
        <h1 className="font-heading text-2xl font-bold md:text-3xl">Camp overview</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {user?.email ?? "admin"} · Agrawal Vikash Jankalyan Samiti
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} data-testid={card.testid}>
            <CardContent className="grid gap-2 p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <card.icon className="h-5 w-5" />
              </span>
              {card.value === undefined ? (
                <div className="h-9 w-14 animate-pulse rounded bg-muted" />
              ) : (
                <p className="font-heading text-3xl font-bold tabular-nums">{card.value}</p>
              )}
              <p className="text-sm text-muted-foreground">{card.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-primary/20">
        <CardContent className="grid gap-4 p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div className="grid gap-1">
            <p className="text-sm font-medium text-muted-foreground">Next camp Sunday</p>
            <p className="font-heading text-xl font-bold" data-testid="admin-next-sunday">
              {stats?.next_sunday ? formatSunday(stats.next_sunday) : "—"}
            </p>
            <p className="text-sm text-muted-foreground" data-testid="admin-next-sunday-count">
              {stats
                ? `${stats.next_sunday_count} patient${stats.next_sunday_count === 1 ? "" : "s"} booked so far`
                : "Loading…"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={stats?.next_sunday ? `/admin/patients?sunday=${stats.next_sunday}` : "/admin/patients"}
              className={buttonVariants({})}
              data-testid="admin-overview-view-list"
            >
              <ClipboardList className="h-4 w-4" /> View Sunday list
            </Link>
            <Link to="/admin/settings" className={buttonVariants({ variant: "outline" })} data-testid="admin-overview-settings">
              <Settings className="h-4 w-4" /> Camp settings
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

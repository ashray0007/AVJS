import { Link } from "react-router-dom";
import { CalendarCheck, ClipboardList, Clock, MapPin, Printer } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatSunday, GENDER_LABELS, tokenLabel } from "@/lib/format";
import type { Appointment, CampInfo } from "@/lib/types";

interface Props {
  appointment: Appointment;
  camp?: CampInfo;
  onBookAnother?: () => void;
}

export default function TokenCard({ appointment, camp, onBookAnother }: Props) {
  const rows: Array<[string, string]> = [
    [
      "Patient",
      `${appointment.full_name} · ${appointment.age} yrs · ${GENDER_LABELS[appointment.gender] ?? appointment.gender}`,
    ],
    ["Sunday", formatSunday(appointment.sunday_date)],
    ["Department", appointment.department],
    ["Reporting time", camp?.camp_time ?? "8:00 AM - 2:00 PM"],
    ["Venue", camp?.location ?? "Community Health Centre (see camp page)"],
    ["Contact", appointment.phone],
  ];

  return (
    <Card className="print-area animate-fade-up border-2 border-primary/30" data-testid="token-card">
      <CardContent className="grid gap-6 p-6 sm:p-8">
        <div className="grid gap-1 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CalendarCheck className="h-6 w-6" />
          </span>
          <h2 className="font-heading text-2xl font-bold">Booking confirmed!</h2>
          <p className="text-sm text-muted-foreground">
            Show this token at the camp entrance on Sunday morning.
          </p>
        </div>

        <div className="rounded-2xl bg-accent px-6 py-5 text-center text-accent-foreground">
          <p className="text-xs font-semibold uppercase tracking-widest">Your token number</p>
          <p className="font-heading text-5xl font-bold tabular-nums" data-testid="token-number">
            {tokenLabel(appointment.token_number)}
          </p>
          <p className="mt-1 font-mono text-sm" data-testid="token-booking-id">
            {appointment.booking_id}
          </p>
        </div>

        <dl className="mx-auto grid w-full max-w-md gap-2 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 border-b border-border/60 pb-2">
              <dt className="shrink-0 font-medium text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col items-center gap-3 print:hidden sm:flex-row sm:justify-center">
          <Button
            variant="outline"
            className="min-h-12"
            onClick={() => window.print()}
            data-testid="token-print-button"
          >
            <Printer className="h-4 w-4" /> Print slip
          </Button>
          <Link to="/my-appointments" className={buttonVariants({})} data-testid="token-view-bookings-link">
            <ClipboardList className="h-4 w-4" /> View my appointments
          </Link>
          {onBookAnother && (
            <Button
              variant="ghost"
              className="min-h-12"
              onClick={onBookAnother}
              data-testid="token-book-another-button"
            >
              Book another
            </Button>
          )}
        </div>

        <p className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground print:hidden">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> Arrive 15 minutes early
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> Carry this token or slip
          </span>
        </p>
      </CardContent>
    </Card>
  );
}

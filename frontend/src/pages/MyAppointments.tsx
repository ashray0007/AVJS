import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, CalendarX2, RefreshCcw } from "lucide-react";
import { toast } from "sonner";

import StatusBadge from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiGet, apiPatch } from "@/lib/api";
import { apiErrorMessage, formatSunday, GENDER_LABELS, tokenLabel } from "@/lib/format";
import type { Appointment, CampInfo, User } from "@/lib/types";

function AppointmentCard({
  appointment,
  showActions,
  onCancel,
  onReschedule,
}: {
  appointment: Appointment;
  showActions: boolean;
  onCancel: (appointment: Appointment) => void;
  onReschedule: (appointment: Appointment) => void;
}) {
  return (
    <Card data-testid={`appointment-card-${appointment.id}`}>
      <CardContent className="grid gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1">
            <p className="font-heading text-lg font-bold leading-tight">{appointment.department}</p>
            <p className="text-sm text-muted-foreground">{formatSunday(appointment.sunday_date)}</p>
          </div>
          <StatusBadge status={appointment.status} testId={`status-badge-${appointment.id}`} />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl bg-muted px-4 py-3 text-sm">
          <span>
            <span className="text-muted-foreground">Token: </span>
            <span className="font-heading font-bold tabular-nums text-primary">
              {tokenLabel(appointment.token_number)}
            </span>
          </span>
          <span>
            <span className="text-muted-foreground">Booking ID: </span>
            <span className="font-mono text-xs">{appointment.booking_id}</span>
          </span>
        </div>
        <div className="grid gap-0.5 text-sm text-muted-foreground">
          <p>
            {appointment.full_name} · {appointment.age} yrs ·{" "}
            {GENDER_LABELS[appointment.gender] ?? appointment.gender}
          </p>
          <p>
            Contact: <span className="tabular-nums">{appointment.phone}</span>
          </p>
          {appointment.symptoms && <p>Concern: “{appointment.symptoms}”</p>}
        </div>
        {showActions && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReschedule(appointment)}
              data-testid={`appointment-reschedule-button-${appointment.id}`}
            >
              <RefreshCcw className="h-4 w-4" /> Reschedule
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => onCancel(appointment)}
              data-testid={`appointment-cancel-button-${appointment.id}`}
            >
              <CalendarX2 className="h-4 w-4" /> Cancel
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function MyAppointments() {
  const user = useOutletContext<User>();
  const queryClient = useQueryClient();
  const apptsQuery = useQuery({
    queryKey: ["my-appointments"],
    queryFn: () => apiGet<Appointment[]>("/appointments/mine"),
  });
  const campQuery = useQuery({ queryKey: ["camp"], queryFn: () => apiGet<CampInfo>("/camp") });

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newSunday, setNewSunday] = useState("");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
    queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
    queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    queryClient.invalidateQueries({ queryKey: ["admin-sundays"] });
  };

  const cancelMutation = useMutation({
    mutationFn: (id: string) => apiPatch<Appointment>(`/appointments/${id}/cancel`),
    onSuccess: (appointment) => {
      toast.success(`Appointment ${appointment.booking_id} cancelled.`);
      setCancelTarget(null);
      invalidate();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, sunday_date }: { id: string; sunday_date: string }) =>
      apiPatch<Appointment>(`/appointments/${id}/reschedule`, { sunday_date }),
    onSuccess: (appointment) => {
      toast.success(
        `Rescheduled to ${formatSunday(appointment.sunday_date)} — new token ${tokenLabel(appointment.token_number)}.`,
      );
      setRescheduleTarget(null);
      invalidate();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const appointments = apptsQuery.data ?? [];
  const nextSundays = campQuery.data?.next_sundays ?? [];
  const isUpcoming = (appointment: Appointment) =>
    appointment.status === "confirmed" && nextSundays.includes(appointment.sunday_date);
  const upcoming = appointments.filter(isUpcoming);
  const history = appointments
    .filter((appointment) => !isUpcoming(appointment))
    .sort((a, b) => b.sunday_date.localeCompare(a.sunday_date));

  const openReschedule = (appointment: Appointment) => {
    setRescheduleTarget(appointment);
    setNewSunday("");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6 lg:py-12">
      <div className="mb-8 grid gap-1">
        <h1 className="font-heading text-3xl font-bold">My Appointments</h1>
        <p className="text-muted-foreground">
          Namaste, {user.full_name.split(" ")[0]} — your Sunday camp bookings are shown here.
        </p>
      </div>

      {apptsQuery.isError ? (
        <Card data-testid="appointments-load-error">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">We couldn't load your appointments.</p>
            <Button variant="outline" onClick={() => apptsQuery.refetch()} data-testid="appointments-retry-button">
              <RefreshCcw className="h-4 w-4" /> Retry
            </Button>
          </CardContent>
        </Card>
      ) : appointments.length === 0 && !apptsQuery.isLoading ? (
        <Card className="border-dashed" data-testid="appointments-empty-state">
          <CardContent className="grid gap-4 p-8 text-center">
            <p className="font-heading text-lg font-bold">No appointments yet</p>
            <p className="text-sm text-muted-foreground">
              Book your free Sunday health checkup — it takes less than a minute.
            </p>
            <Link to="/book" className={`${buttonVariants({})} mx-auto w-fit`} data-testid="empty-state-book-cta">
              <CalendarPlus className="h-4 w-4" /> Book Sunday Appointment
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-8">
          <section className="grid gap-3">
            <h2 className="font-heading text-lg font-bold">Upcoming visits</h2>
            {apptsQuery.isLoading ? (
              <>
                <div className="h-40 animate-pulse rounded-xl bg-muted" />
                <div className="h-40 animate-pulse rounded-xl bg-muted" />
              </>
            ) : upcoming.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No upcoming Sunday visits — book a new appointment anytime.
              </p>
            ) : (
              upcoming.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  showActions
                  onCancel={setCancelTarget}
                  onReschedule={openReschedule}
                />
              ))
            )}
          </section>

          {history.length > 0 && (
            <section className="grid gap-3">
              <h2 className="font-heading text-lg font-bold">History</h2>
              {history.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  showActions={false}
                  onCancel={setCancelTarget}
                  onReschedule={openReschedule}
                />
              ))}
            </section>
          )}
        </div>
      )}

      {/* Cancel dialog */}
      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this appointment?</DialogTitle>
            <DialogDescription>
              {cancelTarget
                ? `${cancelTarget.booking_id} on ${formatSunday(cancelTarget.sunday_date)} (${cancelTarget.department}) will be cancelled. You can book again anytime.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)} data-testid="cancel-keep-button">
              Keep it
            </Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
              data-testid="cancel-confirm-button"
            >
              {cancelMutation.isPending ? "Cancelling…" : "Yes, cancel it"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog
        open={rescheduleTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRescheduleTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule to another Sunday</DialogTitle>
            <DialogDescription>
              {rescheduleTarget
                ? `Currently booked for ${formatSunday(rescheduleTarget.sunday_date)} — ${rescheduleTarget.department}.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="reschedule-sunday">New Sunday date</Label>
            <Select value={newSunday} onValueChange={setNewSunday}>
              <SelectTrigger id="reschedule-sunday" className="h-12" data-testid="reschedule-sunday-select">
                <SelectValue placeholder="Choose a Sunday">
                  {(v) => (v ? formatSunday(v as string) : "")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(campQuery.data?.next_sundays ?? []).map((iso) => (
                  <SelectItem key={iso} value={iso}>
                    {formatSunday(iso)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleTarget(null)} data-testid="reschedule-cancel-button">
              Back
            </Button>
            <Button
              disabled={!newSunday || rescheduleMutation.isPending}
              onClick={() =>
                rescheduleTarget && rescheduleMutation.mutate({ id: rescheduleTarget.id, sunday_date: newSunday })
              }
              data-testid="reschedule-confirm-button"
            >
              {rescheduleMutation.isPending ? "Rescheduling…" : "Confirm reschedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

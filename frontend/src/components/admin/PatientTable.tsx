import { useState } from "react";
import { Trash2 } from "lucide-react";

import StatusBadge from "@/components/common/StatusBadge";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatSunday, GENDER_LABELS, STATUS_LABELS, tokenLabel } from "@/lib/format";
import type { Appointment, AppointmentStatus } from "@/lib/types";

const STATUS_OPTIONS: AppointmentStatus[] = ["confirmed", "completed", "cancelled"];

interface Props {
  appointments: Appointment[];
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onDelete: (id: string) => void;
}

function StatusSelect({
  appointment,
  testId,
  onStatusChange,
}: {
  appointment: Appointment;
  testId: string;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
}) {
  return (
    <Select
      value={appointment.status}
      onValueChange={(value) => onStatusChange(appointment.id, value as AppointmentStatus)}
    >
      <SelectTrigger
        size="sm"
        className="w-32"
        aria-label={`Update status for ${appointment.full_name}`}
        data-testid={testId}
      >
        <SelectValue>{(v) => STATUS_LABELS[v as string]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {STATUS_OPTIONS.map((status) => (
          <SelectItem key={status} value={status}>
            {STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function PatientTable({ appointments, onStatusChange, onDelete }: Props) {
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  return (
    <div className="grid gap-4">
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Token</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Sunday</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Symptoms</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((appointment) => (
              <TableRow key={appointment.id} data-testid={`appointment-row-${appointment.id}`}>
                <TableCell>
                  <span className="block font-heading font-bold tabular-nums">
                    {tokenLabel(appointment.token_number)}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{appointment.booking_id}</span>
                </TableCell>
                <TableCell>
                  <span className="block font-medium">{appointment.full_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {appointment.age} yrs · {GENDER_LABELS[appointment.gender] ?? appointment.gender}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="block tabular-nums">{appointment.phone}</span>
                  <span className="block text-xs text-muted-foreground">{appointment.email ?? "—"}</span>
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatSunday(appointment.sunday_date)}</TableCell>
                <TableCell>{appointment.department}</TableCell>
                <TableCell className="max-w-40">
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {appointment.symptoms ?? "—"}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={appointment.status} testId={`status-badge-${appointment.id}`} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-2">
                    <StatusSelect
                      appointment={appointment}
                      testId={`appointment-status-select-${appointment.id}`}
                      onStatusChange={onStatusChange}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(appointment)}
                      aria-label={`Delete registration ${appointment.booking_id}`}
                      data-testid={`appointment-delete-button-${appointment.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {appointments.length === 0 && (
          <p className="p-8 text-center text-sm text-muted-foreground" data-testid="admin-table-empty">
            No registrations match the current filters.
          </p>
        )}
      </div>

      {/* Mobile cards */}
      <div className="grid gap-3 md:hidden">
        {appointments.map((appointment) => (
          <Card key={appointment.id} data-testid={`appointment-card-${appointment.id}`}>
            <CardContent className="grid gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-heading font-bold">{appointment.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {tokenLabel(appointment.token_number)} · {appointment.booking_id}
                  </p>
                </div>
                <StatusBadge status={appointment.status} testId={`status-badge-mobile-${appointment.id}`} />
              </div>
              <div className="grid gap-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Sunday: </span>
                  {formatSunday(appointment.sunday_date)}
                </p>
                <p>
                  <span className="text-muted-foreground">Department: </span>
                  {appointment.department}
                </p>
                <p>
                  <span className="text-muted-foreground">Phone: </span>
                  <span className="tabular-nums">{appointment.phone}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">Age/Gender: </span>
                  {appointment.age} · {GENDER_LABELS[appointment.gender] ?? appointment.gender}
                </p>
                {appointment.symptoms && <p className="text-muted-foreground">“{appointment.symptoms}”</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusSelect
                  appointment={appointment}
                  testId={`appointment-status-select-mobile-${appointment.id}`}
                  onStatusChange={onStatusChange}
                />
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setDeleteTarget(appointment)}
                  aria-label={`Delete registration ${appointment.booking_id}`}
                  data-testid={`appointment-delete-button-mobile-${appointment.id}`}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {appointments.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No registrations match the current filters.
          </p>
        )}
      </div>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this registration?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `${deleteTarget.full_name} — ${deleteTarget.booking_id} will be permanently removed. Use this only for duplicate entries.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} data-testid="delete-cancel-button">
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) onDelete(deleteTarget.id);
                setDeleteTarget(null);
              }}
              data-testid="delete-confirm-button"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

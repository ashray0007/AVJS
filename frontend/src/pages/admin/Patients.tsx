import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FilterX, Search } from "lucide-react";
import { toast } from "sonner";

import PatientTable from "@/components/admin/PatientTable";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";
import { apiErrorMessage, formatSunday, STATUS_LABELS } from "@/lib/format";
import type { Appointment, AppointmentStatus, CampSettings, SundayList } from "@/lib/types";

const STATUS_OPTIONS: AppointmentStatus[] = ["confirmed", "completed", "cancelled"];

export default function AdminPatients() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [sundayDate, setSundayDate] = useState(searchParams.get("sunday") ?? "");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");

  const sundaysQuery = useQuery({
    queryKey: ["admin-sundays"],
    queryFn: () => apiGet<SundayList>("/admin/sundays"),
  });
  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => apiGet<CampSettings>("/admin/settings"),
  });

  const listQuery = useQuery({
    queryKey: ["admin-appointments", { search: deferredSearch, sundayDate, department, status }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      if (sundayDate) params.set("sunday_date", sundayDate);
      if (department) params.set("department", department);
      if (status) params.set("status", status);
      const qs = params.toString();
      return apiGet<Appointment[]>(`/admin/appointments${qs ? `?${qs}` : ""}`);
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
    queryClient.invalidateQueries({ queryKey: ["admin-sundays"] });
    queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      apiPatch<Appointment>(`/admin/appointments/${id}/status`, { status }),
    onSuccess: (appointment) => {
      toast.success(`${appointment.full_name} marked ${STATUS_LABELS[appointment.status].toLowerCase()}.`);
      invalidate();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete<{ ok: boolean }>(`/admin/appointments/${id}`),
    onSuccess: () => {
      toast.success("Registration deleted.");
      invalidate();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const exportHref = useMemo(() => {
    const params = new URLSearchParams();
    if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
    if (sundayDate) params.set("sunday_date", sundayDate);
    if (department) params.set("department", department);
    if (status) params.set("status", status);
    const qs = params.toString();
    return `/api/admin/export${qs ? `?${qs}` : ""}`;
  }, [deferredSearch, sundayDate, department, status]);

  const hasFilters = Boolean(deferredSearch.trim() || sundayDate || department || status);
  const departments = settingsQuery.data?.departments ?? [];
  const sundays = sundaysQuery.data?.sundays ?? [];

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="grid gap-1">
          <h1 className="font-heading text-2xl font-bold md:text-3xl">Patient registrations</h1>
          <p className="text-sm text-muted-foreground">
            Search, filter, update statuses and export the printable Sunday list.
          </p>
        </div>
        <a href={exportHref} className={buttonVariants({ variant: "outline" })} data-testid="admin-export-csv-button">
          <Download className="h-4 w-4" /> Export CSV / Excel
        </a>
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="admin-search">Search name / phone / booking ID</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="admin-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="e.g. Ramesh, 9876…, SUN-2026…"
              className="h-11 pl-9"
              data-testid="admin-search-input"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="admin-filter-sunday">Sunday date</Label>
          <Select value={sundayDate} onValueChange={setSundayDate}>
            <SelectTrigger id="admin-filter-sunday" className="h-11" data-testid="admin-filter-sunday">
              <SelectValue placeholder="All Sundays">
                {(v) => (v ? formatSunday(v as string) : "All Sundays")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sundays.map((iso) => (
                <SelectItem key={iso} value={iso}>
                  {formatSunday(iso)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="admin-filter-department">Department</Label>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger id="admin-filter-department" className="h-11" data-testid="admin-filter-department">
              <SelectValue placeholder="All departments">{(v) => (v as string) || "All departments"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.name}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="admin-filter-status">Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="admin-filter-status" className="h-11" data-testid="admin-filter-status">
              <SelectValue placeholder="All statuses">
                {(v) => (v ? STATUS_LABELS[v as string] : "All statuses")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            className="h-11"
            onClick={() => {
              setSearch("");
              setSundayDate("");
              setDepartment("");
              setStatus("");
            }}
            data-testid="admin-clear-filters-button"
          >
            <FilterX className="h-4 w-4" /> Clear
          </Button>
        )}
      </div>

      {listQuery.isError ? (
        <p className="rounded-xl border border-dashed border-destructive/40 p-8 text-center text-sm text-destructive">
          Could not load registrations — please retry. {apiErrorMessage(listQuery.error)}
        </p>
      ) : listQuery.isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <PatientTable
          appointments={listQuery.data ?? []}
          onStatusChange={(id, next) => statusMutation.mutate({ id, status: next })}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      )}
    </div>
  );
}

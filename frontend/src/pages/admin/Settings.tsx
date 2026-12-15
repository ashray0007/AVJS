import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiGet, apiPut } from "@/lib/api";
import { apiErrorMessage } from "@/lib/format";
import type { CampSettings, DepartmentItem } from "@/lib/types";

export default function AdminSettings() {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => apiGet<CampSettings>("/admin/settings"),
  });

  const [bookingEnabled, setBookingEnabled] = useState(true);
  const [campTime, setCampTime] = useState("");
  const [location, setLocation] = useState("");
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [newDepartment, setNewDepartment] = useState("");

  useEffect(() => {
    const settings = settingsQuery.data;
    if (!settings) return;
    setBookingEnabled(settings.booking_enabled);
    setCampTime(settings.camp_time);
    setLocation(settings.location);
    setDepartments(settings.departments);
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiPut<CampSettings>("/admin/settings", {
        booking_enabled: bookingEnabled,
        departments,
        camp_time: campTime.trim(),
        location: location.trim(),
      }),
    onSuccess: () => {
      toast.success("Camp settings saved.");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["camp"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const addDepartment = () => {
    const name = newDepartment.trim();
    if (name.length < 2) {
      toast.error("Enter the specialty name (at least 2 letters).");
      return;
    }
    if (departments.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
      toast.error("That specialty is already in the list.");
      return;
    }
    setDepartments((prev) => [...prev, { id: crypto.randomUUID(), name, active: true }]);
    setNewDepartment("");
  };

  const updateDepartment = (id: string, patch: Partial<DepartmentItem>) =>
    setDepartments((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const removeDepartment = (id: string) => setDepartments((prev) => prev.filter((d) => d.id !== id));

  const handleSave = () => {
    if (!campTime.trim()) {
      toast.error("Camp timing cannot be empty.");
      return;
    }
    if (!location.trim()) {
      toast.error("Camp location cannot be empty.");
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div className="grid max-w-3xl gap-6">
      <div className="grid gap-1">
        <h1 className="font-heading text-2xl font-bold md:text-3xl">Camp settings</h1>
        <p className="text-sm text-muted-foreground">
          Control booking availability, camp details and the doctor specialties offered.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Sunday booking availability</CardTitle>
          <CardDescription>
            Turn this off to pause new bookings — existing appointments are kept.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label
            className="flex min-h-12 items-center gap-3 rounded-xl border border-border px-4"
            data-testid="settings-booking-toggle-row"
          >
            <Checkbox
              checked={bookingEnabled}
              onCheckedChange={(checked) => setBookingEnabled(checked === true)}
              data-testid="settings-booking-toggle"
            />
            <span className="text-sm font-medium">
              {bookingEnabled ? "Accepting new Sunday bookings" : "Bookings paused"}
            </span>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Camp details shown to patients</CardTitle>
          <CardDescription>Displayed on the landing page and the booking slip.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="settings-camp-time">Camp timing (Sundays)</Label>
            <Input
              id="settings-camp-time"
              value={campTime}
              onChange={(event) => setCampTime(event.target.value)}
              placeholder="8:00 AM - 2:00 PM"
              className="h-11"
              data-testid="settings-camp-time-input"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="settings-location">Camp location</Label>
            <Input
              id="settings-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Agrasen Hall, Ram Mandir, M.S. Road, Sabalgarh"
              className="h-11"
              data-testid="settings-location-input"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Doctor specialties / departments</CardTitle>
          <CardDescription>
            Inactive specialties disappear from the booking form but keep old appointments intact.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {departments.map((department) => (
            <div key={department.id} className="flex items-center gap-2">
              <Input
                value={department.name}
                onChange={(event) => updateDepartment(department.id, { name: event.target.value })}
                className="h-11"
                aria-label={`Specialty name ${department.name}`}
                data-testid={`settings-department-name-input-${department.id}`}
              />
              <label className="flex shrink-0 items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium">
                <Checkbox
                  checked={department.active}
                  onCheckedChange={(checked) => updateDepartment(department.id, { active: checked === true })}
                  data-testid={`settings-department-active-checkbox-${department.id}`}
                />
                Active
              </label>
              <Button
                variant="outline"
                size="icon"
                onClick={() => removeDepartment(department.id)}
                aria-label={`Remove ${department.name}`}
                data-testid={`settings-department-remove-button-${department.id}`}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          {departments.length === 0 && (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              No specialties yet — add the first one below.
            </p>
          )}
          <div className="flex gap-2">
            <Input
              value={newDepartment}
              onChange={(event) => setNewDepartment(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addDepartment();
                }
              }}
              placeholder="e.g. ENT, Cardiology…"
              className="h-11"
              data-testid="settings-add-department-input"
            />
            <Button variant="outline" className="h-11" onClick={addDepartment} data-testid="settings-add-department-button">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          className="min-h-12 px-6 text-base font-semibold"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          data-testid="settings-save-button"
        >
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save camp settings
        </Button>
      </div>
    </div>
  );
}

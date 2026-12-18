import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiPost } from "@/lib/api";
import { apiErrorMessage, digitsOnly, formatSunday, GENDER_LABELS } from "@/lib/format";
import type { Appointment, AppointmentCreate, CampInfo, Gender, User } from "@/lib/types";

const NAME_RE = /^[A-Za-z][A-Za-z\s.']*$/;

interface FormValues {
  full_name: string;
  age: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  sunday_date: string;
  department: string;
  symptoms: string;
}

function validate(values: FormValues, user: User): Record<string, string> {
  const errors: Record<string, string> = {};
  const trimmedName = values.full_name.trim();
  if (trimmedName.length < 2) {
    errors.full_name = "Please enter the patient's full name.";
  } else if (!NAME_RE.test(trimmedName)) {
    errors.full_name = "Patient name should contain only letters (no numbers).";
  }
  const age = Number(values.age);
  if (!values.age || Number.isNaN(age) || age < 1 || age > 120) {
    errors.age = "Age must be between 1 and 120 years.";
  }
  if (!values.gender) errors.gender = "Please select a gender.";
  if (values.phone.length !== 10) errors.phone = "Enter a 10-digit mobile number (digits only).";
  if (values.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.email.trim() && user.account_type === "email") {
    errors.email = "Email is required for accounts registered with an email ID.";
  }
  if (values.address.trim().length < 5) errors.address = "Please enter your full address (at least 5 characters).";
  if (!values.sunday_date) errors.sunday_date = "Please choose a Sunday for your visit.";
  if (!values.department) errors.department = "Please choose a doctor / department.";
  return errors;
}

interface Props {
  user: User;
  camp: CampInfo | undefined;
  onBooked: (appointment: Appointment) => void;
}

export default function SundayBookingForm({ user, camp, onBooked }: Props) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<FormValues>(() => ({
    full_name: user.full_name,
    age: "",
    gender: "",
    phone: user.phone ?? "",
    email: user.email ?? "",
    address: "",
    sunday_date: "",
    department: "",
    symptoms: "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (patch: Partial<FormValues>) => setValues((prev) => ({ ...prev, ...patch }));

  const sundayOptions = useMemo(() => camp?.next_sundays ?? [], [camp]);
  const departmentOptions = useMemo(() => (camp?.departments ?? []).filter((d) => d.active), [camp]);

  const mutation = useMutation({
    mutationFn: (payload: AppointmentCreate) => apiPost<Appointment>("/appointments", payload),
    onSuccess: (appointment) => {
      toast.success(`Booking confirmed — ${appointment.booking_id}`);
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      onBooked(appointment);
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values, user);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields before submitting.");
      return;
    }
    mutation.mutate({
      full_name: values.full_name.trim(),
      age: Number(values.age),
      gender: values.gender as Gender,
      phone: values.phone,
      email: values.email.trim() ? values.email.trim() : null,
      address: values.address.trim(),
      sunday_date: values.sunday_date,
      department: values.department,
      symptoms: values.symptoms.trim() ? values.symptoms.trim() : null,
    });
  };

  const fieldError = (key: string) =>
    errors[key] ? (
      <p
        className="text-sm font-medium text-destructive"
        data-testid={`booking-${key.replace(/_/g, "-")}-error`}
      >
        {errors[key]}
      </p>
    ) : null;

  return (
    <Card className="animate-fade-up">
      <CardHeader>
        <CardTitle className="font-heading text-xl">Appointment details</CardTitle>
        <CardDescription>
          Fields marked * are required. The checkup is completely free — no payment is ever asked for.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="booking-full-name">Full name of patient *</Label>
            <Input
              id="booking-full-name"
              value={values.full_name}
              onChange={(event) =>
                set({ full_name: event.target.value.replace(/[^A-Za-z\s.']/g, "") })
              }
              placeholder="e.g. Ramesh Gupta"
              className="h-12 text-base"
              autoComplete="name"
              data-testid="booking-full-name-input"
            />
            {fieldError("full_name")}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="booking-age">Age (1–120) *</Label>
              <Input
                id="booking-age"
                type="number"
                min={1}
                max={120}
                inputMode="numeric"
                value={values.age}
                onChange={(event) => set({ age: event.target.value })}
                placeholder="e.g. 45"
                className="h-12 text-base"
                data-testid="booking-age-input"
              />
              {fieldError("age")}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="booking-gender">Gender *</Label>
              <Select value={values.gender} onValueChange={(value) => set({ gender: value })}>
                <SelectTrigger id="booking-gender" className="h-12 text-base" data-testid="booking-gender-select">
                  <SelectValue placeholder="Select">{(v) => GENDER_LABELS[v as string] ?? "Select"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {fieldError("gender")}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="booking-phone">Mobile number (10 digits) *</Label>
            <Input
              id="booking-phone"
              inputMode="numeric"
              maxLength={10}
              value={values.phone}
              onChange={(event) => set({ phone: digitsOnly(event.target.value) })}
              placeholder="10-digit mobile number"
              className="h-12 text-base"
              autoComplete="tel"
              data-testid="booking-phone-input"
            />
            {fieldError("phone")}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="booking-email">
              Email ID {user.account_type === "email" ? "*" : "(optional)"}
            </Label>
            <Input
              id="booking-email"
              type="email"
              value={values.email}
              onChange={(event) => set({ email: event.target.value })}
              placeholder="you@example.com"
              className="h-12 text-base"
              autoComplete="email"
              data-testid="booking-email-input"
            />
            {fieldError("email")}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="booking-address">Full address *</Label>
            <Textarea
              id="booking-address"
              rows={2}
              value={values.address}
              onChange={(event) => set({ address: event.target.value })}
              placeholder="House no., street, locality, city"
              className="min-h-12 text-base"
              data-testid="booking-address-textarea"
            />
            {fieldError("address")}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="booking-sunday">Preferred Sunday date *</Label>
            <Select
              value={values.sunday_date}
              onValueChange={(value) => set({ sunday_date: value })}
              disabled={!camp}
            >
              <SelectTrigger id="booking-sunday" className="h-12 text-base" data-testid="booking-sunday-select">
                <SelectValue placeholder={camp ? "Choose a Sunday" : "Loading Sundays…"}>
                  {(v) => (v ? formatSunday(v as string) : camp ? "Choose a Sunday" : "Loading…")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {sundayOptions.map((iso) => (
                  <SelectItem key={iso} value={iso}>
                    {formatSunday(iso)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">The camp runs on Sundays only.</p>
            {fieldError("sunday_date")}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="booking-department">Doctor / department *</Label>
            <Select
              value={values.department}
              onValueChange={(value) => set({ department: value })}
              disabled={!camp}
            >
              <SelectTrigger
                id="booking-department"
                className="h-12 text-base"
                data-testid="booking-department-select"
              >
                <SelectValue placeholder={camp ? "Choose department" : "Loading…"}>
                  {(v) => (v as string) || ""}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {departmentOptions.map((department) => (
                  <SelectItem key={department.id} value={department.name}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldError("department")}
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="booking-symptoms">Brief health concern / symptoms (optional)</Label>
            <Textarea
              id="booking-symptoms"
              rows={2}
              value={values.symptoms}
              onChange={(event) => set({ symptoms: event.target.value })}
              placeholder="e.g. knee pain while walking, blurred vision…"
              className="min-h-12 text-base"
              data-testid="booking-symptoms-textarea"
            />
          </div>

          <div className="grid gap-3 sm:col-span-2">
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full text-base font-semibold"
              disabled={mutation.isPending || !camp}
              data-testid="booking-submit-button"
            >
              {mutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <CalendarCheck className="h-5 w-5" />
              )}
              {mutation.isPending ? "Booking…" : "Confirm free booking"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              You will receive a token number instantly — bring it to the camp entrance on Sunday.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
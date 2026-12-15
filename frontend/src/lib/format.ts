import { format, parseISO } from "date-fns";

import { ApiError } from "./api";

/** FastAPI error bodies: a string, a 422 detail array, or null — never render the raw object. */
export function formatApiErrorDetail(detail: unknown): string {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => (item && typeof item.msg === "string" ? item.msg : JSON.stringify(item)))
      .join(" ");
  }
  if (typeof detail === "object" && typeof (detail as { msg?: unknown }).msg === "string") {
    return (detail as { msg: string }).msg;
  }
  return String(detail);
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body as { detail?: unknown } | null;
    return formatApiErrorDetail(body?.detail ?? body ?? error.message);
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

/** sunday_date arrives as YYYY-MM-DD — parse as local midnight so the calendar day never shifts. */
export function formatSunday(iso: string): string {
  return format(parseISO(`${iso}T00:00:00`), "EEEE, d MMM yyyy");
}

export function formatDateTime(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy, h:mm a");
}

export function tokenLabel(token: number): string {
  return `#${String(token).padStart(3, "0")}`;
}

export const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
};

export const STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

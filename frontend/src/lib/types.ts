// Mirror of the backend Pydantic models — keep in sync in the same edit (see TEMPLATE.md §4).

export type Role = "patient" | "admin";
export type AccountType = "phone" | "email";
export type Gender = "male" | "female" | "other";
export type AppointmentStatus = "confirmed" | "completed" | "cancelled";

export interface User {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: Role;
  account_type: AccountType;
  created_at: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  active: boolean;
}

export interface CampInfo {
  booking_enabled: boolean;
  departments: DepartmentItem[];
  camp_time: string;
  location: string;
  organization: string;
  next_sundays: string[];
}

export interface CampSettings {
  id: string;
  booking_enabled: boolean;
  departments: DepartmentItem[];
  camp_time: string;
  location: string;
  organization: string;
}

export interface Appointment {
  id: string;
  booking_id: string;
  token_number: number;
  user_id: string;
  full_name: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string;
  sunday_date: string;
  department: string;
  symptoms: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentCreate {
  full_name: string;
  age: number;
  gender: Gender;
  phone: string;
  email?: string | null;
  address: string;
  sunday_date: string;
  department: string;
  symptoms?: string | null;
}

export interface OverviewStats {
  total_patients: number;
  upcoming_bookings: number;
  completed_checkups: number;
  cancelled_bookings: number;
  next_sunday: string | null;
  next_sunday_count: number;
}

export interface SundayList {
  sundays: string[];
}

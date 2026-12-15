import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "@/components/admin/AdminLayout";
import { RequireAdmin, RequireAuth } from "@/components/auth/RequireAuth";
import PatientLayout from "@/components/layout/PatientLayout";
import { Toaster } from "@/components/ui/sonner";
import AdminLogin from "@/pages/AdminLogin";
import AdminOverview from "@/pages/admin/Overview";
import AdminPatients from "@/pages/admin/Patients";
import AdminSettings from "@/pages/admin/Settings";
import Book from "@/pages/Book";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import MyAppointments from "@/pages/MyAppointments";
import Register from "@/pages/Register";

// One <Route> per page; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Routes>
        <Route element={<PatientLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<RequireAuth />}>
            <Route path="/book" element={<Book />} />
            <Route path="/my-appointments" element={<MyAppointments />} />
          </Route>
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/patients" element={<AdminPatients />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}

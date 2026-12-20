import { createFileRoute, Outlet } from "@tanstack/react-router";
import { CalendarCheck, FileText, LayoutDashboard, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { doctorProfile } from "@/data/mock";

export const Route = createFileRoute("/doctor")({
  component: DoctorLayout,
});

const items: NavItem[] = [
  { to: "/doctor", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/doctor/patients", label: "Patients", icon: Users, exact: false },
  { to: "/doctor/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
  { to: "/doctor/prescriptions", label: "Prescriptions", icon: FileText, exact: false },
];

function DoctorLayout() {
  return (
    <DashboardShell
      roleLabel="Doctor"
      userName={doctorProfile.name}
      userDetail={`${doctorProfile.specialization} · ${doctorProfile.clinic}`}
      initials={doctorProfile.initials}
      items={items}
    >
      <Outlet />
    </DashboardShell>
  );
}

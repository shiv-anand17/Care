import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BellRing, CalendarCheck, ClipboardList, FileHeart, LayoutDashboard, MapPin } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { patientProfile } from "@/data/mock";

export const Route = createFileRoute("/patient")({
  component: PatientLayout,
});

const items: NavItem[] = [
  { to: "/patient", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/patient/records", label: "My Records", icon: FileHeart, exact: false },
  { to: "/patient/doctors", label: "Find Doctors", icon: MapPin, exact: false },
  { to: "/patient/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
  { to: "/patient/reminders", label: "Reminders", icon: BellRing, exact: false },
  { to: "/patient/access-log", label: "Access Log", icon: ClipboardList, exact: false },
];

function PatientLayout() {
  return (
    <DashboardShell
      roleLabel="Patient"
      userName={patientProfile.name}
      userDetail={patientProfile.uid}
      initials={patientProfile.initials}
      items={items}
    >
      <Outlet />
    </DashboardShell>
  );
}

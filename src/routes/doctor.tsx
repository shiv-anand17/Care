import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { CalendarCheck, FileText, LayoutDashboard, UserCog, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { getSessionUserFn } from "@/lib/auth.server";
import { initialsOf } from "@/lib/format";

export const Route = createFileRoute("/doctor")({
  beforeLoad: async () => {
    const user = await getSessionUserFn();
    if (!user) {
      throw redirect({ to: "/auth", search: { role: "doctor", mode: "login" } });
    }
    if (user.role !== "doctor") {
      throw redirect({ to: user.role === "patient" ? "/patient" : "/admin" });
    }
    return { user };
  },
  component: DoctorLayout,
});

const items: NavItem[] = [
  { to: "/doctor", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/doctor/patients", label: "Patients", icon: Users, exact: false },
  { to: "/doctor/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
  { to: "/doctor/prescriptions", label: "Prescriptions", icon: FileText, exact: false },
  { to: "/doctor/profile", label: "Profile & Availability", icon: UserCog, exact: false },
];

function DoctorLayout() {
  const { user } = Route.useRouteContext();
  const specialization = user.doctorProfile?.specialization ?? "Doctor";
  const clinic = user.doctorProfile?.clinicName ?? "";

  return (
    <DashboardShell
      roleLabel="Doctor"
      userName={user.fullName}
      userDetail={clinic ? `${specialization} · ${clinic}` : specialization}
      initials={initialsOf(user.fullName)}
      items={items}
    >
      {user.doctorProfile && !user.doctorProfile.verified && (
        <div role="note" className="mb-5 rounded-2xl bg-warning-soft p-4 text-sm text-warning">
          Verification pending: your medical registration ({user.doctorProfile.registrationNumber}) has not been approved by an admin yet.
        </div>
      )}
      <Outlet />
    </DashboardShell>
  );
}

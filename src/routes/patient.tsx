import { createFileRoute, Outlet, useHydrated } from "@tanstack/react-router";
import {
  BellRing,
  CalendarCheck,
  FileHeart,
  FolderLock,
  HeartPulse,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wand2,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { useDemoStore } from "@/lib/demo-store";
import { initialsOf } from "@/lib/format";

export const Route = createFileRoute("/patient")({
  component: PatientLayout,
});

const items: NavItem[] = [
  { to: "/patient", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/patient/locker", label: "Medical Locker", icon: FolderLock, exact: false },
  { to: "/patient/summary", label: "AI Health Summary", icon: Sparkles, exact: false },
  { to: "/patient/history", label: "Medical History", icon: HeartPulse, exact: false },
  { to: "/patient/doctors", label: "Doctor Search", icon: Search, exact: false },
  { to: "/patient/recommended", label: "Recommended Doctors", icon: Wand2, exact: false },
  { to: "/patient/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
  { to: "/patient/records", label: "Prescriptions", icon: FileHeart, exact: false },
  { to: "/patient/reminders", label: "Reminders", icon: BellRing, exact: false },
  { to: "/patient/sharing", label: "Privacy & Sharing", icon: ShieldCheck, exact: false },
  { to: "/patient/profile", label: "Profile", icon: UserRound, exact: false },
];

function PatientLayout() {
  const { profile } = useDemoStore();
  // The portal reads data saved in this browser, so its pages render once the browser has taken over.
  const hydrated = useHydrated();

  return (
    <DashboardShell
      roleLabel="Patient"
      userName={profile.name}
      userDetail={profile.uid}
      initials={initialsOf(profile.name)}
      items={items}
    >
      {hydrated ? (
        <Outlet />
      ) : (
        <div className="space-y-4" aria-busy="true" aria-label="Loading your records">
          <div className="h-9 w-56 animate-pulse rounded-xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      )}
    </DashboardShell>
  );
}

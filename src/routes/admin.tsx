import { useState } from "react";
import { createFileRoute, Outlet, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { CalendarCheck, LayoutDashboard, LogOut, ShieldCheck, Stethoscope, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { getSessionUserFn, signOutServerFn } from "@/lib/auth.server";
import { initialsOf } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const user = await getSessionUserFn();
    if (!user) {
      throw redirect({ to: "/admin/login" });
    }
    if (user.role !== "admin") {
      throw redirect({ to: user.role === "doctor" ? "/doctor" : "/patient" });
    }
    return { user };
  },
  component: AdminLayout,
});

const items: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/doctors", label: "Doctor Management", icon: Stethoscope, exact: false },
  { to: "/admin/users", label: "User Management", icon: Users, exact: false },
  { to: "/admin/appointments", label: "Appointments", icon: CalendarCheck, exact: false },
];

function AdminLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await getSupabaseBrowserClient().auth.signOut().catch(() => undefined);
      await signOutServerFn().catch(() => undefined);
      await router.invalidate();
    } finally {
      setSigningOut(false);
      await navigate({ to: "/admin/login" });
    }
  };

  const topBar = (
    <div className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-border bg-card/90 px-8 backdrop-blur-md lg:flex">
      <div className="flex items-center gap-2.5 text-sm">
        <ShieldCheck className="size-4 text-primary" />
        <span className="font-semibold text-foreground">Care Administration</span>
        <StatusBadge tone="green">Verified Admin</StatusBadge>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium leading-none">{user.fullName}</p>
          <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={signingOut}
          onClick={() => void handleLogout()}
        >
          <LogOut className="size-4" />
          {signingOut ? "Signing out…" : "Log out"}
        </Button>
      </div>
    </div>
  );

  return (
    <DashboardShell
      roleLabel="Admin"
      userName={user.fullName}
      userDetail={user.email}
      initials={initialsOf(user.fullName)}
      items={items}
      topBar={topBar}
    >
      <Outlet />
    </DashboardShell>
  );
}

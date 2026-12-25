import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { getSessionUserFn } from "@/lib/auth.server";
import { initialsOf } from "@/lib/format";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const user = await getSessionUserFn();
    if (!user) {
      throw redirect({ to: "/auth", search: { role: "patient", mode: "login" } });
    }
    if (user.role !== "admin") {
      throw redirect({ to: user.role === "doctor" ? "/doctor" : "/patient" });
    }
    return { user };
  },
  component: AdminLayout,
});

const items: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
];

function AdminLayout() {
  const { user } = Route.useRouteContext();

  return (
    <DashboardShell
      roleLabel="Admin"
      userName={user.fullName}
      userDetail={user.email}
      initials={initialsOf(user.fullName)}
      items={items}
    >
      <Outlet />
    </DashboardShell>
  );
}

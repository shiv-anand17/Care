import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: pageMeta("Admin dashboard — Care", "Platform administration and doctor verification."),
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  return (
    <>
      <PageHeader
        title="Admin Portal"
        description="Protected administrator workspace."
        action={<StatusBadge tone="green">Admin verified</StatusBadge>}
      />
      <Panel title="Phase 2 Auth & Role Guard Active">
        <div className="flex items-start gap-3 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            You are signed in with the <span className="font-semibold text-foreground">admin</span> role verified
            server-side via Supabase Auth and <code className="font-mono text-xs">user_roles</code>. Doctor
            verification and user management tables will be connected in upcoming phases.
          </p>
        </div>
      </Panel>
    </>
  );
}

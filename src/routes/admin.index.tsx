import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarCheck, Loader2, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { AdminDoctorItem } from "@/lib/phase4-mappers";
import { getAdminDoctorsFn, setDoctorVerificationFn } from "@/lib/phase4.server";
import type { AdminOverviewStats } from "@/lib/phase5-mappers";
import { getAdminOverviewFn } from "@/lib/phase5.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: pageMeta("Admin dashboard — Care", "Platform overview, doctor verification, and account oversight."),
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [doctors, setDoctors] = useState<AdminDoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [overview, rows] = await Promise.all([getAdminOverviewFn(), getAdminDoctorsFn()]);
      setStats(overview);
      setDoctors(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleVerify = async (doc: AdminDoctorItem, verified: boolean) => {
    setUpdatingId(doc.userId);
    try {
      const res = await setDoctorVerificationFn({ data: { doctorUserId: doc.userId, verified } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update verification status.");
        return;
      }
      toast.success(verified ? `${doc.fullName} verified` : `Verification revoked for ${doc.fullName}`);
      await load();
    } finally {
      setUpdatingId(null);
    }
  };

  const pending = doctors.filter((d) => !d.verified);
  const verified = doctors.filter((d) => d.verified);

  return (
    <>
      <PageHeader
        title="Admin Portal"
        description="Platform overview, doctor verification, and administrative oversight."
        action={<StatusBadge tone="green">Admin verified</StatusBadge>}
      />

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading platform overview…
          </div>
        </Panel>
      ) : (
        <div className="space-y-6">
          {stats && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Panel>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Patients</p>
                <p className="mt-2 text-3xl font-semibold">{stats.totalPatients}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.activeAccounts} active · {stats.suspendedAccounts} suspended total
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Doctors</p>
                <p className="mt-2 text-3xl font-semibold">{stats.totalDoctors}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.verifiedDoctors} verified · {stats.pendingDoctors} pending
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Appointments</p>
                <p className="mt-2 text-3xl font-semibold">{stats.totalAppointments}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.upcomingAppointments} upcoming · {stats.completedAppointments} completed
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Quick links</p>
                <div className="mt-3 flex flex-col gap-2">
                  <Button asChild variant="outline" size="sm" className="justify-start">
                    <Link to="/admin/users">
                      <Users className="size-4" />
                      User Management
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="justify-start">
                    <Link to="/admin/appointments">
                      <CalendarCheck className="size-4" />
                      Appointments
                    </Link>
                  </Button>
                </div>
              </Panel>
            </div>
          )}

          <Panel title={`Pending verification (${pending.length})`}>
            {pending.length === 0 ? (
              <p className="text-sm text-muted-foreground">No doctor registrations awaiting verification.</p>
            ) : (
              <ul className="space-y-3">
                {pending.map((doc) => (
                  <li key={doc.userId} className="rounded-xl border border-border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold">{doc.fullName}</h3>
                          <StatusBadge tone="amber">Pending</StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {doc.specialization} · Reg. {doc.registrationNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.clinicName}, {doc.city} · {doc.email}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={updatingId === doc.userId}
                        onClick={() => void toggleVerify(doc, true)}
                      >
                        <BadgeCheck className="size-4" />
                        {updatingId === doc.userId ? "Updating…" : "Approve & verify"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={`Verified doctors (${verified.length})`}>
            {verified.length === 0 ? (
              <p className="text-sm text-muted-foreground">No verified doctors yet.</p>
            ) : (
              <ul className="space-y-3">
                {verified.map((doc) => (
                  <li key={doc.userId} className="rounded-xl border border-border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold">{doc.fullName}</h3>
                          <StatusBadge tone="green">Verified</StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {doc.specialization} · Reg. {doc.registrationNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.clinicName}, {doc.city} · {doc.email}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updatingId === doc.userId}
                        onClick={() => void toggleVerify(doc, false)}
                      >
                        <ShieldAlert className="size-4" />
                        {updatingId === doc.userId ? "Updating…" : "Revoke verification"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

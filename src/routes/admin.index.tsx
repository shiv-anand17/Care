import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [overview, rows] = await Promise.all([getAdminOverviewFn(), getAdminDoctorsFn()]);
      setStats(overview);
      setDoctors(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load platform overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const approveDoctor = async (doc: AdminDoctorItem) => {
    setUpdatingId(doc.userId);
    try {
      const res = await setDoctorVerificationFn({ data: { doctorUserId: doc.userId, verified: true } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not approve verification.");
        return;
      }
      toast.success(`${doc.fullName} approved & verified`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not approve verification.");
    } finally {
      setUpdatingId(null);
    }
  };

  const pending = doctors.filter((d) => !d.verified);
  const totalAccounts = stats ? stats.totalPatients + stats.totalDoctors : 0;

  return (
    <>
      <PageHeader
        title="Admin Overview"
        description="Real-time platform metrics, practitioner verification queue, and administrative controls."
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        }
      />

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading platform overview…
          </div>
        </Panel>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load overview</AlertTitle>
          <AlertDescription className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="size-4" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-6">
          {stats && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Panel>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Users</p>
                  <Users className="size-4 text-primary" />
                </div>
                <p className="mt-2 text-3xl font-semibold">{totalAccounts}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.totalPatients} patients · {stats.activeAccounts} active · {stats.suspendedAccounts} suspended
                </p>
              </Panel>

              <Panel>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Registered Doctors</p>
                  <Stethoscope className="size-4 text-primary" />
                </div>
                <p className="mt-2 text-3xl font-semibold">{stats.totalDoctors}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.verifiedDoctors} verified · {stats.pendingDoctors} pending
                </p>
              </Panel>

              <Panel>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Pending Verifications</p>
                  <Clock className="size-4 text-warning" />
                </div>
                <p className="mt-2 text-3xl font-semibold">{stats.pendingDoctors}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.pendingDoctors === 0 ? "All doctor requests reviewed" : "Awaiting credential review"}
                </p>
              </Panel>

              <Panel>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Appointments</p>
                  <CalendarCheck className="size-4 text-primary" />
                </div>
                <p className="mt-2 text-3xl font-semibold">{stats.totalAppointments}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.upcomingAppointments} upcoming · {stats.completedAppointments} completed · {stats.cancelledAppointments} cancelled
                </p>
              </Panel>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel
              title={`Pending Doctor Verifications (${pending.length})`}
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/admin/doctors">
                    View all doctors
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              }
            >
              {pending.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No doctor registrations are currently awaiting verification.
                </div>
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
                          onClick={() => void approveDoctor(doc)}
                        >
                          <BadgeCheck className="size-4" />
                          {updatingId === doc.userId ? "Approving…" : "Approve"}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Administration Modules">
              <div className="space-y-3">
                <Link
                  to="/admin/doctors"
                  className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:bg-secondary/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Stethoscope className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Doctor Management</p>
                      <p className="text-xs text-muted-foreground">
                        Verify credentials and manage directory access
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>

                <Link
                  to="/admin/users"
                  className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:bg-secondary/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Users className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">User Management</p>
                      <p className="text-xs text-muted-foreground">
                        Filter accounts, suspend or reactivate access
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>

                <Link
                  to="/admin/appointments"
                  className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:bg-secondary/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <CalendarCheck className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Appointment Oversight</p>
                      <p className="text-xs text-muted-foreground">
                        Monitor schedules and cancel upcoming bookings
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>

                <div className="rounded-xl bg-secondary/70 p-3.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <ShieldCheck className="size-4 text-primary" />
                    Clinical Privacy Safeguard
                  </div>
                  <p className="mt-1">
                    Administrator accounts oversee verification, account status, and scheduling only. Private patient medical records and documents remain inaccessible without patient consent.
                  </p>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}

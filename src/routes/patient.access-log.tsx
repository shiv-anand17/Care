import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import {
  getPatientAccessLogFn,
  revokePatientSessionFn,
  type PatientAccessSessionItem,
  type PatientAuditLogItem,
} from "@/lib/consent.server";
import { formatDateTime } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/access-log")({
  head: () => ({
    meta: pageMeta("Access log — Care", "See which doctors opened your records, and when."),
  }),
  component: AccessLogPage,
});

function sessionStatus(session: PatientAccessSessionItem, now: number) {
  if (session.revokedAt) return { label: "Revoked by you", tone: "amber" as const, active: false };
  if (session.endedAt) return { label: "Ended by doctor", tone: "gray" as const, active: false };
  if (now >= new Date(session.expiresAt).getTime()) return { label: "Expired", tone: "gray" as const, active: false };
  return { label: "Active", tone: "green" as const, active: true };
}

const eventLabels: Record<string, string> = {
  otp_requested: "Doctor requested record access (OTP sent)",
  otp_delivery_failed: "OTP delivery failed",
  otp_verified: "OTP approved",
  otp_failed: "Invalid OTP attempt",
  session_started: "20-minute access session started",
  record_viewed: "Doctor viewed your profile",
  session_ended_by_doctor: "Doctor ended the session",
  session_revoked_by_patient: "You revoked access",
};

function AccessLogPage() {
  const [sessions, setSessions] = useState<PatientAccessSessionItem[]>([]);
  const [logs, setLogs] = useState<PatientAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const data = await getPatientAccessLogFn();
      setSessions(data.sessions);
      setLogs(data.logs);
      setNow(Date.now());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const revoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const res = await revokePatientSessionFn({ data: { sessionId } });
      if (!res.ok) {
        toast.error("Could not revoke session.");
        return;
      }
      toast.success("Access ended immediately");
      await load();
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Access Log"
        description="Every 20-minute OTP session and audit event on your records."
        action={
          <Button asChild variant="outline">
            <Link to="/patient/sharing" search={{}}>Manage sharing</Link>
          </Button>
        }
      />
      <div className="mb-5 flex gap-3 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p>Doctor OTP sessions expire automatically after 20 minutes. You can end an active session immediately.</p>
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-28 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading access sessions…
          </div>
        </Panel>
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-base font-semibold">Doctor OTP Sessions</h2>
            {sessions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                No doctor OTP sessions recorded yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {sessions.map((entry) => {
                  const status = sessionStatus(entry, now);
                  return (
                    <li key={entry.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold">{entry.doctorName}</h3>
                          <p className="truncate text-sm text-muted-foreground">
                            {[entry.specialization, entry.clinicName].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      </div>
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-muted-foreground">
                          Started {formatDateTime(entry.startedAt)} · expires {formatDateTime(entry.expiresAt)}
                        </p>
                        {status.active && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={revokingId === entry.id}
                            onClick={() => void revoke(entry.id)}
                          >
                            {revokingId === entry.id ? "Ending…" : "End access now"}
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <Panel title="Audit Trail">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No audit events recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {logs.map((log) => (
                  <li key={log.id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-medium">{eventLabels[log.eventType] ?? log.eventType}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</span>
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

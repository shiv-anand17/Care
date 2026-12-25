import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  getPatientAccessLogFn,
  revokePatientSessionFn,
  type PatientAccessSessionItem,
  type PatientAuditLogItem,
} from "@/lib/consent.server";
import { formatDateTime } from "@/lib/format";
import type { PrivacySettingsState } from "@/lib/phase4-mappers";
import { getPatientPrivacySettingsFn, updatePatientPrivacySettingsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";
import { Route as PatientLayoutRoute } from "./patient";

type SharingSearch = { doctor?: string };

export const Route = createFileRoute("/patient/sharing")({
  validateSearch: (search: Record<string, unknown>): SharingSearch => {
    const doctor = search["doctor"];
    return typeof doctor === "string" && doctor.trim() ? { doctor: doctor.trim() } : {};
  },
  head: () => ({
    meta: pageMeta("Privacy & sharing — Care", "Control OTP consent sessions and manage your privacy settings."),
  }),
  component: PatientSharingPage,
});

function sessionStatus(session: PatientAccessSessionItem, now: number) {
  if (session.revokedAt) return { label: "Revoked by you", tone: "amber" as const, active: false };
  if (session.endedAt) return { label: "Ended by doctor", tone: "gray" as const, active: false };
  if (now >= new Date(session.expiresAt).getTime()) return { label: "Expired", tone: "gray" as const, active: false };
  return { label: "Active", tone: "green" as const, active: true };
}

function PatientSharingPage() {
  const { user } = PatientLayoutRoute.useRouteContext();
  const [settings, setSettings] = useState<PrivacySettingsState>({
    allowSummary: true,
    appointmentEmails: true,
    shareAlerts: true,
  });
  const [sessions, setSessions] = useState<PatientAccessSessionItem[]>([]);
  const [logs, setLogs] = useState<PatientAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      const [privacy, accessData] = await Promise.all([
        getPatientPrivacySettingsFn(),
        getPatientAccessLogFn(),
      ]);
      setSettings(privacy);
      setSessions(accessData.sessions);
      setLogs(accessData.logs);
      setNow(Date.now());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateSetting = async (patch: Partial<PrivacySettingsState>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    const res = await updatePatientPrivacySettingsFn({ data: next });
    if (!res.ok) {
      toast.error(res.error ?? "Could not save privacy setting.");
      await load();
      return;
    }
    toast.success("Privacy setting updated");
  };

  const revoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const res = await revokePatientSessionFn({ data: { sessionId } });
      if (!res.ok) {
        toast.error("Could not revoke session.");
        return;
      }
      toast.success("Doctor access revoked immediately");
      await load();
    } finally {
      setRevokingId(null);
    }
  };

  const uid = user.patientProfile?.patientUid ?? "";

  return (
    <>
      <PageHeader
        title="Privacy & Sharing"
        description="Manage OTP consent sessions and your privacy preferences."
        action={
          <Button asChild variant="outline">
            <Link to="/patient/access-log">Full access log</Link>
          </Button>
        }
      />

      <div className="mb-5 flex gap-3 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p>
          Verified doctors can only open your records for 20 minutes after you share your Patient UID and confirm the
          6-digit OTP sent to your email. You can revoke any active session immediately below.
        </p>
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading privacy & consent settings…
          </div>
        </Panel>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Share via Patient UID & OTP">
              <p className="text-sm leading-relaxed text-muted-foreground">
                During a visit, give your verified doctor your Patient UID. Care emails a 6-digit one-time code to{" "}
                <span className="font-medium text-foreground">{user.email}</span> for your approval.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary p-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Your Patient UID</p>
                  <p className="mt-1 font-mono text-xl font-semibold tracking-widest text-primary">{uid || "—"}</p>
                </div>
                {uid && <CopyButton value={uid} label="Copy UID" />}
              </div>
            </Panel>

            <Panel title="Privacy settings">
              <ul className="space-y-4">
                <li className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="setting-summary" className="text-sm font-medium">
                      Health summaries
                    </Label>
                    <p className="text-xs text-muted-foreground">Allow building structured summaries from your records.</p>
                  </div>
                  <Switch
                    id="setting-summary"
                    checked={settings.allowSummary}
                    onCheckedChange={(allowSummary) => void updateSetting({ allowSummary })}
                  />
                </li>
                <li className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="setting-emails" className="text-sm font-medium">
                      Appointment notifications
                    </Label>
                    <p className="text-xs text-muted-foreground">Updates for upcoming or cancelled visits.</p>
                  </div>
                  <Switch
                    id="setting-emails"
                    checked={settings.appointmentEmails}
                    onCheckedChange={(appointmentEmails) => void updateSetting({ appointmentEmails })}
                  />
                </li>
                <li className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="setting-alerts" className="text-sm font-medium">
                      Share alerts
                    </Label>
                    <p className="text-xs text-muted-foreground">Log and alert when a doctor accesses your records.</p>
                  </div>
                  <Switch
                    id="setting-alerts"
                    checked={settings.shareAlerts}
                    onCheckedChange={(shareAlerts) => void updateSetting({ shareAlerts })}
                  />
                </li>
              </ul>
            </Panel>
          </div>

          <Panel title="Active & past consent sessions" className="mt-5">
            {sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No doctor OTP sessions recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {sessions.map((session) => {
                  const status = sessionStatus(session, now);
                  return (
                    <li key={session.id} className="rounded-xl border border-border p-4">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{session.doctorName}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {[session.specialization, session.clinicName].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          Started {formatDateTime(session.startedAt)} · expires {formatDateTime(session.expiresAt)}
                        </span>
                        {status.active && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={revokingId === session.id}
                            onClick={() => void revoke(session.id)}
                          >
                            {revokingId === session.id ? "Revoking…" : "Revoke access"}
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Recent privacy activity" className="mt-5">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No audit activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {logs.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm">{item.eventType.replace(/_/g, " ")}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

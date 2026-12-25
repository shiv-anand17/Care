import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { nearbyDoctors } from "@/data/mock";
import { useDemoStore } from "@/lib/demo-store";
import { formatDateTime, newId } from "@/lib/format";
import { createShare, revokeShare, saveSettings } from "@/lib/patient-store";
import { pageMeta } from "@/lib/seo";
import { expiryFrom, expiryOptions, shareStatus } from "@/lib/sharing";

type SharingSearch = { doctor?: string };

const verifiedDoctors = nearbyDoctors.filter((d) => d.verified);

export const Route = createFileRoute("/patient/sharing")({
  validateSearch: (search: Record<string, unknown>): SharingSearch => {
    const doctor = search["doctor"];
    return typeof doctor === "string" && verifiedDoctors.some((d) => d.id === doctor) ? { doctor } : {};
  },
  head: () => ({
    meta: pageMeta("Privacy & sharing — Care", "Control who can view your records and manage your privacy settings."),
  }),
  component: PatientSharingPage,
});

function PatientSharingPage() {
  const { doctor: initialDoctor } = Route.useSearch();
  const { documents, summaryVersions, shares, settings, activity } = useDemoStore();
  const [doctorId, setDoctorId] = useState(initialDoctor ?? verifiedDoctors[0]?.id ?? "");
  const [hours, setHours] = useState<number>(expiryOptions[0].hours);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [includesSummary, setIncludesSummary] = useState(false);
  const [purpose, setPurpose] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (initialDoctor) setDoctorId(initialDoctor);
  }, [initialDoctor]);

  const toggleDoc = (name: string) => {
    setSelectedDocs((prev) => (prev.includes(name) ? prev.filter((d) => d !== name) : [...prev, name]));
  };

  const handleShare = (event: FormEvent) => {
    event.preventDefault();
    const doc = verifiedDoctors.find((d) => d.id === doctorId);
    if (!doc) {
      toast.error("Select a verified doctor.");
      return;
    }
    if (selectedDocs.length === 0 && !includesSummary) {
      toast.error("Select at least one document or your confirmed health summary.");
      return;
    }
    const created = Date.now();
    setNow(created);
    createShare({
      id: newId("SH"),
      doctorId: doc.id,
      doctorName: doc.name,
      clinic: doc.clinic,
      documentNames: selectedDocs,
      includesSummary,
      purpose: purpose.trim() || "Consultation",
      createdAt: new Date(created).toISOString(),
      expiresAt: expiryFrom(created, hours),
      revokedAt: null,
    });
    setSelectedDocs([]);
    setIncludesSummary(false);
    setPurpose("");
    toast.success(`Shared records with ${doc.name}`);
  };

  return (
    <>
      <PageHeader
        title="Privacy & Sharing"
        description="Choose which verified doctors can view your records, and for how long."
      />

      <div className="mb-5 flex gap-3 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p>Every share expires automatically after the chosen duration, and you can revoke access at any time.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Share records with a doctor">
          <form onSubmit={handleShare} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="share-doctor">Verified doctor</Label>
              <Select value={doctorId} onValueChange={setDoctorId}>
                <SelectTrigger id="share-doctor" className="h-11 w-full">
                  <SelectValue placeholder="Select doctor" />
                </SelectTrigger>
                <SelectContent>
                  {verifiedDoctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name} · {d.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="share-duration">Access duration</Label>
              <Select value={String(hours)} onValueChange={(v) => setHours(Number(v))}>
                <SelectTrigger id="share-duration" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {expiryOptions.map((opt) => (
                    <SelectItem key={opt.hours} value={String(opt.hours)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Documents to share</Label>
              {documents.length === 0 ? (
                <p className="text-xs text-muted-foreground">No documents in your locker yet.</p>
              ) : (
                <ul className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-border p-3">
                  {documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-2.5">
                      <Checkbox
                        id={`share-doc-${doc.id}`}
                        checked={selectedDocs.includes(doc.name)}
                        onCheckedChange={() => toggleDoc(doc.name)}
                      />
                      <label htmlFor={`share-doc-${doc.id}`} className="min-w-0 flex-1 truncate text-sm">
                        {doc.name}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {summaryVersions.length > 0 && (
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="share-summary"
                  checked={includesSummary}
                  onCheckedChange={(checked) => setIncludesSummary(checked === true)}
                />
                <label htmlFor="share-summary" className="text-sm">
                  Include confirmed health summary (version {summaryVersions[0]?.version})
                </label>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="share-purpose">Purpose (optional)</Label>
              <Input
                id="share-purpose"
                value={purpose}
                maxLength={100}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g. Follow-up consultation"
                className="h-11"
              />
            </div>

            <Button type="submit" className="w-full sm:w-auto">
              <Share2 className="size-4" />
              Share selected records
            </Button>
          </form>
        </Panel>

        <div className="space-y-5">
          <Panel title="Privacy settings">
            <ul className="space-y-4">
              <li className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="setting-summary" className="text-sm font-medium">
                    AI health summaries
                  </Label>
                  <p className="text-xs text-muted-foreground">Allow building demo summaries from your records.</p>
                </div>
                <Switch
                  id="setting-summary"
                  checked={settings.allowSummary}
                  onCheckedChange={(allowSummary) => {
                    saveSettings({ ...settings, allowSummary });
                    toast.success("Privacy setting updated");
                  }}
                />
              </li>
              <li className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="setting-emails" className="text-sm font-medium">
                    Appointment reminders
                  </Label>
                  <p className="text-xs text-muted-foreground">Email updates for upcoming or cancelled visits.</p>
                </div>
                <Switch
                  id="setting-emails"
                  checked={settings.appointmentEmails}
                  onCheckedChange={(appointmentEmails) => {
                    saveSettings({ ...settings, appointmentEmails });
                    toast.success("Privacy setting updated");
                  }}
                />
              </li>
              <li className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="setting-alerts" className="text-sm font-medium">
                    Share alerts
                  </Label>
                  <p className="text-xs text-muted-foreground">Notify when a doctor views shared records.</p>
                </div>
                <Switch
                  id="setting-alerts"
                  checked={settings.shareAlerts}
                  onCheckedChange={(shareAlerts) => {
                    saveSettings({ ...settings, shareAlerts });
                    toast.success("Privacy setting updated");
                  }}
                />
              </li>
            </ul>
          </Panel>

          <Panel title="Recent privacy activity">
            {activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {activity.slice(0, 6).map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm">{item.text}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(item.at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Shared access" className="mt-5">
        {shares.length === 0 ? (
          <p className="text-sm text-muted-foreground">You haven't shared any records yet.</p>
        ) : (
          <ul className="space-y-3">
            {shares.map((share) => {
              const status = shareStatus(share, now);
              return (
                <li key={share.id} className="rounded-xl border border-border p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{share.doctorName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {share.clinic} · {share.purpose}
                      </p>
                    </div>
                    <StatusBadge tone={status === "active" ? "green" : status === "expired" ? "gray" : "amber"}>
                      {status === "active" ? "Active" : status === "expired" ? "Expired" : "Revoked"}
                    </StatusBadge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Items: {share.documentNames.join(", ") || "None"}
                    {share.includesSummary ? (share.documentNames.length ? ", Health summary" : "Health summary") : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Expires {formatDateTime(share.expiresAt)}
                    </span>
                    {status === "active" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setNow(Date.now());
                          revokeShare(share.id);
                          toast.success(`Revoked ${share.doctorName}'s access`);
                        }}
                      >
                        Revoke access
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}

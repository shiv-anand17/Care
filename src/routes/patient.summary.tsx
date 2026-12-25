import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { DemoNotice } from "@/components/patient/DemoNotice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Prescription } from "@/data/mock";
import type { LockerDocument, MedicalHistory, PatientProfile, SummaryItem, SummaryVersion } from "@/data/patient-mock";
import { getPatientDocumentsFn, getPatientHistoryFn, getPatientRecordsFn } from "@/lib/clinical.server";
import { emptyHistory } from "@/lib/clinical-mappers";
import { useDemoStore } from "@/lib/demo-store";
import { formatDateTime } from "@/lib/format";
import { buildSummary } from "@/lib/health-summary";
import { confirmSummary, editSummaryItem, setSummaryDraft } from "@/lib/patient-store";
import { getPatientPrivacySettingsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";
import { Route as PatientLayoutRoute } from "./patient";

export const Route = createFileRoute("/patient/summary")({
  head: () => ({
    meta: pageMeta("AI health summary — Care", "A demo health summary built from your records, for you to review and confirm."),
  }),
  component: SummaryPage,
});

function SummaryPage() {
  const { user } = PatientLayoutRoute.useRouteContext();
  const { summaryDraft, summaryVersions } = useDemoStore();
  const [allowSummary, setAllowSummary] = useState(true);
  const [history, setHistory] = useState<MedicalHistory>(emptyHistory);
  const [documents, setDocuments] = useState<LockerDocument[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [working, setWorking] = useState(false);
  const [viewing, setViewing] = useState<SummaryVersion | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPatientHistoryFn(), getPatientDocumentsFn(), getPatientRecordsFn(), getPatientPrivacySettingsFn()])
      .then(([hist, docs, recs, privacy]) => {
        if (cancelled) return;
        setHistory(hist.history);
        setDocuments(docs);
        setPrescriptions(recs.prescriptions);
        setAllowSummary(privacy.allowSummary);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const profile: PatientProfile = {
    uid: user.patientProfile?.patientUid ?? "",
    name: user.fullName,
    email: user.email,
    phone: user.phone ?? "",
    age: user.patientProfile?.age != null ? String(user.patientProfile.age) : "",
    gender: user.patientProfile?.gender ?? "",
    bloodGroup: user.patientProfile?.bloodGroup ?? "",
    address: user.patientProfile?.address ?? "",
    emergencyContact: user.patientProfile?.emergencyContact ?? "",
  };

  const generate = async () => {
    setWorking(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setSummaryDraft(buildSummary({ profile, history, documents, prescriptions }));
    setWorking(false);
  };

  const confirm = () => {
    confirmSummary();
    toast.success("Summary confirmed and saved");
  };

  return (
    <>
      <PageHeader title="AI Health Summary" description="An organised view of your records that you review before it is saved." />
      <DemoNotice>
        Demo only. This summary is put together from your sample profile, medical history and locker by simple rules.
        It is not a real AI analysis and not a medical diagnosis. Always ask a doctor about your health.
      </DemoNotice>

      {!allowSummary ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            Health summaries are switched off in your privacy settings.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/patient/sharing" search={{}}>Open privacy settings</Link>
          </Button>
        </Panel>
      ) : summaryDraft ? (
        <Panel
          title={`Draft · generated ${formatDateTime(summaryDraft.createdAt)}`}
          action={<StatusBadge tone="amber">Waiting for your review</StatusBadge>}
        >
          <p className="mb-4 text-sm text-muted-foreground">Read each part, correct anything that is wrong, then confirm.</p>
          <ul className="space-y-4">
            {summaryDraft.items.map((item) => (
              <li key={item.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={`summary-${item.id}`} className="text-sm font-semibold">{item.section}</label>
                  <StatusBadge tone="gray">Source: {item.source}</StatusBadge>
                  {item.verify && <StatusBadge tone="amber">Please verify</StatusBadge>}
                </div>
                <Textarea
                  id={`summary-${item.id}`}
                  value={item.text}
                  rows={3}
                  maxLength={1200}
                  onChange={(event) => editSummaryItem(item.id, event.target.value)}
                  className="mt-3 bg-card"
                />
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={confirm}><CheckCircle2 className="size-4" />Confirm and save version</Button>
            <Button variant="outline" onClick={() => void generate()} disabled={working}>
              {working ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Regenerate
            </Button>
            <Button variant="ghost" onClick={() => setSummaryDraft(null)}><Trash2 className="size-4" />Discard draft</Button>
          </div>
        </Panel>
      ) : (
        <Panel>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Create a structured summary from your medical history and the {documents.length} document
            {documents.length === 1 ? "" : "s"} in your locker. Nothing is saved until you confirm it.
          </p>
          <Button className="mt-4" onClick={() => void generate()} disabled={working}>
            {working ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {working ? "Preparing your summary…" : "Generate summary (demo)"}
          </Button>
        </Panel>
      )}

      <Panel title="Confirmed versions" className="mt-5">
        {summaryVersions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No confirmed summary yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {summaryVersions.map((version) => (
              <li key={version.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Version {version.version}</p>
                  <p className="text-xs text-muted-foreground">Confirmed {formatDateTime(version.confirmedAt)}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setViewing(version)}>View</Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Health summary · version {viewing?.version}</DialogTitle>
            <DialogDescription>
              Confirmed {viewing ? formatDateTime(viewing.confirmedAt) : ""}. Demo summary, not a medical diagnosis.
            </DialogDescription>
          </DialogHeader>
          <SummaryText items={viewing?.items ?? []} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function SummaryText({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="space-y-4">
      {items.map((item) => (
        <div key={item.id}>
          <dt className="text-sm font-semibold">{item.section}</dt>
          <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

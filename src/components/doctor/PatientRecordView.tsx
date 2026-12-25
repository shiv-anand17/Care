import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download, FileText, HeartPulse, Loader2, Lock, Sparkles, Timer } from "lucide-react";
import { toast } from "sonner";
import { Panel, StatusBadge } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { DemoNotice } from "@/components/patient/DemoNotice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Prescription } from "@/data/mock";
import { historySections, type LockerDocument, type MedicalHistory, type PatientProfile } from "@/data/patient-mock";
import {
  getDoctorDocumentSignedUrlFn,
  getDoctorPatientClinicalBundleFn,
} from "@/lib/clinical.server";
import { emptyHistory, type ConsultationView } from "@/lib/clinical-mappers";
import { endDoctorSessionFn, getDoctorActivePatientRecordFn, type ActivePatientRecordResult } from "@/lib/consent.server";
import { formatBytes, formatDate, initialsOf } from "@/lib/format";
import { buildSummary } from "@/lib/health-summary";
import { PrescriptionForm } from "./PrescriptionForm";

type PatientRecordViewProps = {
  uid: string;
  sessionId: string;
  expiresAt: string;
  onClose: () => void;
};

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/** What the doctor sees during an active 20-minute consented session. */
export function PatientRecordView({ sessionId, expiresAt, onClose }: PatientRecordViewProps) {
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);
  const [deniedReason, setDeniedReason] = useState<string | null>(null);
  const [record, setRecord] = useState<Extract<ActivePatientRecordResult, { active: true }> | null>(null);
  const [history, setHistory] = useState<MedicalHistory>(emptyHistory);
  const [documents, setDocuments] = useState<LockerDocument[]>([]);
  const [consultations, setConsultations] = useState<ConsultationView[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, new Date(expiresAt).getTime() - Date.now()));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showFullHistory, setShowFullHistory] = useState(false);

  const loadClinicalBundle = useCallback(async () => {
    const bundle = await getDoctorPatientClinicalBundleFn({ data: { sessionId } });
    if (!bundle.ok) {
      setRecord(null);
      setDeniedReason(bundle.reason);
      return;
    }
    setHistory(bundle.history);
    setDocuments(bundle.documents);
    setConsultations(bundle.consultations);
    setPrescriptions(bundle.prescriptions);
  }, [sessionId]);

  useEffect(() => {
    let cancelled = false;

    const verifyAndLoad = async (logView: boolean) => {
      try {
        const res = await getDoctorActivePatientRecordFn({ data: { sessionId, logView } });
        if (cancelled) return;
        if (!res.active) {
          setRecord(null);
          setDeniedReason(res.reason);
          return;
        }
        setRecord(res);
        setDeniedReason(null);
        await loadClinicalBundle();
      } catch {
        if (!cancelled) {
          setRecord(null);
          setDeniedReason("Could not verify active consent session.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void verifyAndLoad(true);
    const interval = setInterval(() => void verifyAndLoad(false), 20_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [sessionId, loadClinicalBundle]);

  useEffect(() => {
    const expiryMs = new Date(record?.session.expiresAt ?? expiresAt).getTime();
    const tick = () => {
      const next = Math.max(0, expiryMs - Date.now());
      setRemainingMs(next);
      if (next === 0) {
        setRecord(null);
        setDeniedReason("Your 20-minute access session has expired.");
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, record?.session.expiresAt]);

  const handleEndSession = async () => {
    setEnding(true);
    try {
      await endDoctorSessionFn({ data: { sessionId } });
      toast.info("Access session ended.");
    } finally {
      setEnding(false);
      onClose();
    }
  };

  const openDocument = async (doc: LockerDocument) => {
    const res = await getDoctorDocumentSignedUrlFn({
      data: { sessionId, documentId: doc.id, download: true },
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  };

  const mergedProfile: PatientProfile | null = useMemo(() => {
    if (!record) return null;
    return {
      uid: record.patient.uid,
      name: record.patient.fullName,
      email: record.patient.email,
      phone: record.patient.phone ?? "",
      age: record.patient.age != null ? String(record.patient.age) : "",
      gender: record.patient.gender ?? "",
      bloodGroup: record.patient.bloodGroup ?? "",
      address: record.patient.address ?? "",
      emergencyContact: record.patient.emergencyContact ?? "",
    };
  }, [record]);

  const summaryItems = useMemo(() => {
    if (!mergedProfile) return [];
    return buildSummary({
      profile: mergedProfile,
      history,
      documents,
      prescriptions,
    });
  }, [mergedProfile, history, documents, prescriptions]);

  if (loading) {
    return (
      <Panel>
        <div className="flex h-36 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          Verifying consent session…
        </div>
      </Panel>
    );
  }

  if (deniedReason || !mergedProfile) {
    return (
      <Panel title="Access ended">
        <div className="flex items-start gap-3 rounded-xl bg-warning-soft p-4 text-sm text-warning">
          <Lock className="mt-0.5 size-4 shrink-0" />
          <p>{deniedReason ?? "This patient record session is no longer active."}</p>
        </div>
        <Button variant="outline" size="sm" className="mt-4" onClick={onClose}>
          Return to UID lookup
        </Button>
      </Panel>
    );
  }

  const details = [
    { label: "Age", value: mergedProfile.age ? `${mergedProfile.age} years` : "Not recorded" },
    { label: "Gender", value: mergedProfile.gender || "Not recorded" },
    { label: "Blood group", value: mergedProfile.bloodGroup || "Not recorded" },
    { label: "Phone", value: mergedProfile.phone || "Not recorded" },
  ];

  const openMedicalHistory = () => {
    setShowFullHistory(false);
    setHistoryOpen(true);
  };

  return (
    <div className="space-y-5" data-testid="patient-record">
      <Panel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
              {initialsOf(mergedProfile.name)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{mergedProfile.name}</h2>
              <p className="font-mono text-sm text-muted-foreground">{mergedProfile.uid}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={remainingMs <= 120_000 ? "amber" : "green"}>
              <Timer className="mr-1.5 size-3.5" />
              Access ends in {formatRemaining(remainingMs)}
            </StatusBadge>
            <Button variant="default" size="sm" onClick={openMedicalHistory}>
              <HeartPulse className="size-4" />
              Medical History
            </Button>
            <Button variant="outline" size="sm" disabled={ending} onClick={() => void handleEndSession()}>
              {ending ? "Ending…" : "End session"}
            </Button>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {details.map((item) => (
            <div key={item.label} className="rounded-xl bg-secondary px-4 py-3">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-0.5 text-sm font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex gap-3 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-semibold">Allergies:</span>{" "}
            {history.allergies.length > 0 ? history.allergies.join(", ") : "None recorded"} ·{" "}
            <span className="font-semibold">Conditions:</span>{" "}
            {history.conditions.length > 0 ? history.conditions.join(", ") : "None recorded"}
          </p>
        </div>
      </Panel>

      <Panel title="Write Consultation & Prescription">
        <PrescriptionForm
          sessionId={sessionId}
          patientName={mergedProfile.name}
          onSaved={loadClinicalBundle}
        />
      </Panel>

      <div>
        <h2 className="mb-3 text-base font-semibold">Prescription history</h2>
        {prescriptions.length === 0 ? (
          <Panel>
            <p className="text-sm text-muted-foreground">No prescriptions recorded for {mergedProfile.name} yet.</p>
          </Panel>
        ) : (
          <div className="space-y-4">
            {prescriptions.map((p) => (
              <PrescriptionCard key={p.id} prescription={p} />
            ))}
          </div>
        )}
      </div>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              {showFullHistory ? `Full Medical History · ${mergedProfile.name}` : `AI Health Summary · ${mergedProfile.name}`}
            </DialogTitle>
            <DialogDescription>
              Patient UID <span className="font-mono font-semibold text-foreground">{mergedProfile.uid}</span>
            </DialogDescription>
          </DialogHeader>

          <DemoNotice>
            Rule-based summary generated from the patient's live Supabase records. It is not a real AI diagnosis.
          </DemoNotice>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {showFullHistory ? "Complete recorded history, consultations & documents" : "Summarised overview"}
            </p>
            <Button
              type="button"
              variant={showFullHistory ? "outline" : "secondary"}
              size="sm"
              onClick={() => setShowFullHistory((prev) => !prev)}
            >
              {showFullHistory ? "Back to AI Health Summary" : "View Full History"}
            </Button>
          </div>

          {!showFullHistory ? (
            <dl className="space-y-4">
              {summaryItems.map((item) => (
                <div key={item.id} className="rounded-xl border border-border p-3.5">
                  <dt className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {item.section}
                    <StatusBadge tone="gray">Source: {item.source}</StatusBadge>
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {historySections.map((section) => {
                  const entries = history[section.key];
                  return (
                    <div key={section.key} className="rounded-xl border border-border p-3.5">
                      <h3 className="text-sm font-semibold">{section.label}</h3>
                      {entries.length === 0 ? (
                        <p className="mt-1.5 text-xs text-muted-foreground">None recorded.</p>
                      ) : (
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                          {entries.map((entry, idx) => (
                            <li key={`${section.key}-${idx}`}>{entry}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border p-3.5">
                <h3 className="text-sm font-semibold">Medical records & locker documents ({documents.length})</h3>
                {documents.length === 0 ? (
                  <p className="mt-1.5 text-xs text-muted-foreground">No documents uploaded.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {documents.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText className="size-4 shrink-0 text-primary" />
                          <span className="truncate font-medium">{doc.name}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {doc.category} · {formatDate(doc.uploadedAt)} · {formatBytes(doc.sizeBytes)}
                          </span>
                          <Button type="button" variant="outline" size="sm" onClick={() => void openDocument(doc)}>
                            <Download className="size-3.5" />
                            Open
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border p-3.5">
                <h3 className="text-sm font-semibold">Previous consultations ({consultations.length})</h3>
                {consultations.length === 0 ? (
                  <p className="mt-1.5 text-xs text-muted-foreground">No consultations recorded.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {consultations.map((c) => (
                      <li key={c.id} className="py-2 text-sm first:pt-0 last:pb-0">
                        <p className="font-medium">{c.diagnosis}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.visitDate} · {c.doctorName} ({c.clinicName})
                          {c.clinicalNotes ? ` — ${c.clinicalNotes}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border p-3.5">
                <h3 className="text-sm font-semibold">Recorded prescriptions ({prescriptions.length})</h3>
                {prescriptions.length === 0 ? (
                  <p className="mt-1.5 text-xs text-muted-foreground">No prescriptions recorded.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {prescriptions.map((rx) => (
                      <li key={rx.id} className="py-2 text-sm first:pt-0 last:pb-0">
                        <p className="font-medium">{rx.diagnosis}</p>
                        <p className="text-xs text-muted-foreground">
                          {rx.date} · {rx.doctor} ({rx.clinic}) · {rx.medicines.map((m) => m.name).join(", ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

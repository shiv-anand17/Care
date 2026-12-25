import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Stethoscope } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import type { Prescription } from "@/data/mock";
import type { ConsultationView } from "@/lib/clinical-mappers";
import { getPatientRecordsFn } from "@/lib/clinical.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/records")({
  head: () => ({
    meta: pageMeta("My records — Care", "Every consultation, diagnosis and prescription in your Care record."),
  }),
  component: RecordsPage,
});

function RecordsPage() {
  const [consultations, setConsultations] = useState<ConsultationView[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getPatientRecordsFn()
      .then((res) => {
        if (cancelled) return;
        setConsultations(res.consultations);
        setPrescriptions(res.prescriptions);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="My Records"
        description={`${prescriptions.length} prescription${prescriptions.length === 1 ? "" : "s"} and ${consultations.length} consultation${consultations.length === 1 ? "" : "s"} saved in your record.`}
      />

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading your clinical records…
          </div>
        </Panel>
      ) : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-base font-semibold">Prescriptions</h2>
            {prescriptions.length === 0 ? (
              <Panel>
                <p className="text-sm text-muted-foreground">No prescriptions recorded yet.</p>
              </Panel>
            ) : (
              <div className="space-y-4">
                {prescriptions.map((p) => (
                  <PrescriptionCard key={p.id} prescription={p} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold">Consultations & Visits</h2>
            {consultations.length === 0 ? (
              <Panel>
                <p className="text-sm text-muted-foreground">No consultation notes recorded yet.</p>
              </Panel>
            ) : (
              <ul className="space-y-3">
                {consultations.map((c) => (
                  <li key={c.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold">{c.diagnosis}</h3>
                        <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                          <Stethoscope className="size-4 shrink-0" />
                          <span className="truncate">
                            {c.doctorName}
                            {c.specialization ? ` · ${c.specialization}` : ""}
                            {c.clinicName ? ` · ${c.clinicName}` : ""}
                          </span>
                        </p>
                      </div>
                      <span className="text-sm font-medium">{c.visitDate}</span>
                    </div>
                    {c.reason && (
                      <p className="mt-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">Reason: </span>
                        {c.reason}
                      </p>
                    )}
                    {c.clinicalNotes && (
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        <span className="font-medium text-foreground">Clinical notes: </span>
                        {c.clinicalNotes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}

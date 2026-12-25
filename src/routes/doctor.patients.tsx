import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { getDoctorPatientsFn, type DoctorPatientSummary } from "@/lib/clinical.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/patients")({
  head: () => ({
    meta: pageMeta("Patients — Care", "Patients you have seen recently. Records open only with their OTP."),
  }),
  component: PatientsPage,
});

function PatientsPage() {
  const [patients, setPatients] = useState<DoctorPatientSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getDoctorPatientsFn()
      .then((rows) => {
        if (!cancelled) setPatients(rows);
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
      <PageHeader title="Patients" description="People you've consulted or accessed with OTP consent. Opening a record always requires an active OTP session." />
      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading patients…
          </div>
        </Panel>
      ) : patients.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            No patients yet. Enter a Patient UID on the dashboard to request OTP access.
          </p>
        </Panel>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {patients.map((patient) => (
            <li key={patient.uid} className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold">{patient.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {patient.age != null ? `${patient.age} yrs` : "Age not set"} · {patient.gender || "Gender not set"}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-primary">{patient.uid}</span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Last visit {patient.lastVisit} · {patient.reason}
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/doctor" search={{ uid: patient.uid }}>
                  <KeyRound className="size-4" />
                  Request access
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

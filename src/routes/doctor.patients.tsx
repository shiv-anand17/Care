import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { PageHeader } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { doctorPatients } from "@/data/mock";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/patients")({
  head: () => ({
    meta: pageMeta("Patients — MediSphere", "Patients you have seen recently. Records open only with their OTP."),
  }),
  component: PatientsPage,
});

function PatientsPage() {
  return (
    <>
      <PageHeader title="Patients" description="People you've seen recently. Opening a record always needs their OTP." />
      <ul className="grid gap-4 md:grid-cols-2">
        {doctorPatients.map((patient) => (
          <li key={patient.uid} className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">{patient.name}</h2>
                <p className="text-sm text-muted-foreground">{patient.age} · {patient.gender}</p>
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
    </>
  );
}

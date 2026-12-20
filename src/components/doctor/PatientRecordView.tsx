import { AlertTriangle, Timer } from "lucide-react";
import { Panel, StatusBadge } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { Button } from "@/components/ui/button";
import { patientProfile } from "@/data/mock";
import { useDemoStore } from "@/lib/demo-store";
import { PrescriptionForm } from "./PrescriptionForm";

/** What the doctor sees after the OTP is confirmed: the patient's record and the prescription form. */
export function PatientRecordView({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { prescriptions } = useDemoStore();
  const details = [
    { label: "Age", value: `${patientProfile.age} years` },
    { label: "Gender", value: patientProfile.gender },
    { label: "Blood group", value: patientProfile.bloodGroup },
    { label: "Phone", value: patientProfile.phone },
  ];

  return (
    <div className="space-y-5" data-testid="patient-record">
      <Panel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
              {patientProfile.initials}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{patientProfile.name}</h2>
              <p className="font-mono text-sm text-muted-foreground">{uid}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone="green">
              <Timer className="mr-1.5 size-3.5" />
              Access for 30 minutes
            </StatusBadge>
            <Button variant="outline" size="sm" onClick={onClose}>Close record</Button>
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
            <span className="font-semibold">Allergies:</span> {patientProfile.allergies.join(", ")} ·{" "}
            <span className="font-semibold">Conditions:</span> {patientProfile.conditions.join(", ")}
          </p>
        </div>
      </Panel>

      <Panel title="Write Prescription">
        <PrescriptionForm patientName={patientProfile.name} />
      </Panel>

      <div>
        <h2 className="mb-3 text-base font-semibold">Prescription history</h2>
        <div className="space-y-4">
          {prescriptions.map((p) => (
            <PrescriptionCard key={p.id} prescription={p} />
          ))}
        </div>
      </div>
    </div>
  );
}

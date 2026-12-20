import { Pill, Stethoscope } from "lucide-react";
import type { Prescription } from "@/data/mock";

export function PrescriptionCard({ prescription }: { prescription: Prescription }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{prescription.diagnosis}</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Stethoscope className="size-4 shrink-0" />
            <span className="min-w-0 truncate">
              {prescription.doctor} · {prescription.clinic}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium">{prescription.date}</p>
          <p className="font-mono text-xs text-muted-foreground">{prescription.id}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {prescription.medicines.map((medicine) => (
          <li key={medicine.name} className="flex gap-3 rounded-xl bg-secondary px-3 py-2.5 text-sm">
            <Pill className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="font-medium">{medicine.name}</span>
              <span className="block text-xs text-muted-foreground">
                {medicine.dosage} · {medicine.frequency} · {medicine.duration}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {prescription.notes && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Advice: </span>
          {prescription.notes}
        </p>
      )}
    </article>
  );
}

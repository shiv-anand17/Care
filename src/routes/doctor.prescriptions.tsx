import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { Button } from "@/components/ui/button";
import type { Prescription } from "@/data/mock";
import { getDoctorPrescriptionsFn } from "@/lib/clinical.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/prescriptions")({
  head: () => ({
    meta: pageMeta("Prescriptions — Care for doctors", "Prescriptions you have written for your patients."),
  }),
  component: DoctorPrescriptionsPage,
});

function DoctorPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getDoctorPrescriptionsFn()
      .then((rows) => {
        if (!cancelled) setPrescriptions(rows);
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
        title="Prescriptions"
        description="Prescriptions you've written."
        action={
          <Button asChild>
            <Link to="/doctor">Write a new one</Link>
          </Button>
        }
      />
      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading prescriptions…
          </div>
        </Panel>
      ) : prescriptions.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">You haven't written any prescriptions yet.</p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {prescriptions.map((p) => (
            <PrescriptionCard key={p.id} prescription={p} />
          ))}
        </div>
      )}
    </>
  );
}

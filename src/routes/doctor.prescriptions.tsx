import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { Button } from "@/components/ui/button";
import { doctorProfile } from "@/data/mock";
import { useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/prescriptions")({
  head: () => ({
    meta: pageMeta("Prescriptions — MediSphere for doctors", "Prescriptions you have written for your patients."),
  }),
  component: DoctorPrescriptionsPage,
});

function DoctorPrescriptionsPage() {
  const { prescriptions } = useDemoStore();
  const mine = prescriptions.filter((p) => p.doctor === doctorProfile.name);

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
      <div className="space-y-4">
        {mine.map((p) => (
          <PrescriptionCard key={p.id} prescription={p} />
        ))}
      </div>
    </>
  );
}

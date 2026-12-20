import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/records")({
  head: () => ({
    meta: pageMeta("My records — MediSphere", "Every prescription and diagnosis in your MediSphere record."),
  }),
  component: RecordsPage,
});

function RecordsPage() {
  const { prescriptions } = useDemoStore();
  return (
    <>
      <PageHeader title="My Records" description={`${prescriptions.length} prescriptions saved in your record.`} />
      <div className="space-y-4">
        {prescriptions.map((p) => (
          <PrescriptionCard key={p.id} prescription={p} />
        ))}
      </div>
    </>
  );
}

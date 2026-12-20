import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { doctorSchedule } from "@/data/mock";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/appointments")({
  head: () => ({
    meta: pageMeta("Appointments — MediSphere for doctors", "Today's patient appointments at your clinic."),
  }),
  component: DoctorAppointmentsPage,
});

function DoctorAppointmentsPage() {
  return (
    <>
      <PageHeader title="Appointments" description={`${doctorSchedule.length} patients booked for today.`} />
      <ul className="space-y-3">
        {doctorSchedule.map((slot) => (
          <li key={slot.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary">{slot.time}</p>
                <h2 className="truncate text-base font-semibold">{slot.patient}</h2>
                <p className="truncate text-sm text-muted-foreground">{slot.reason}</p>
              </div>
              <StatusBadge tone={slot.status === "Done" ? "green" : slot.status === "Waiting" ? "amber" : "teal"}>
                {slot.status}
              </StatusBadge>
            </div>
            {slot.status !== "Done" && (
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link to="/doctor">Open record with UID</Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

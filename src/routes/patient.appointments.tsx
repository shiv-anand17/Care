import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/data/mock";
import { cancelAppointment, useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/appointments")({
  head: () => ({
    meta: pageMeta("Appointments — Care", "Your upcoming and past doctor appointments."),
  }),
  component: AppointmentsPage,
});

function AppointmentsPage() {
  const { appointments } = useDemoStore();
  const upcoming = appointments.filter((a) => a.status === "upcoming");
  const past = appointments.filter((a) => a.status !== "upcoming");

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Your upcoming visits, and previous ones with their status."
        action={
          <Button asChild>
            <Link to="/patient/doctors"><Plus className="size-4" />Book appointment</Link>
          </Button>
        }
      />
      <h2 className="mb-3 text-base font-semibold">Upcoming</h2>
      {upcoming.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Nothing booked yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {upcoming.map((a) => (
            <AppointmentRow key={a.id} appointment={a} />
          ))}
        </ul>
      )}
      <h2 className="mb-3 mt-8 text-base font-semibold">Previous</h2>
      <ul className="space-y-3">
        {past.map((a) => (
          <AppointmentRow key={a.id} appointment={a} />
        ))}
      </ul>
    </>
  );
}

function AppointmentRow({ appointment }: { appointment: Appointment }) {
  const upcoming = appointment.status === "upcoming";
  return (
    <li className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{appointment.doctor}</h3>
          <p className="text-sm text-muted-foreground">{appointment.specialization}</p>
        </div>
        <StatusBadge tone={upcoming ? "teal" : appointment.status === "completed" ? "green" : "gray"}>
          {upcoming ? "Upcoming" : appointment.status === "completed" ? "Completed" : "Cancelled"}
        </StatusBadge>
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
        <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-primary" />{appointment.date}</li>
        <li className="flex items-center gap-2"><Clock className="size-4 text-primary" />{appointment.time}</li>
        <li className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{appointment.clinic}</li>
      </ul>
      {upcoming && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => {
            cancelAppointment(appointment.id);
            toast.info("Appointment cancelled");
          }}
        >
          Cancel appointment
        </Button>
      )}
    </li>
  );
}

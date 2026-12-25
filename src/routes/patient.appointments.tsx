import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, Loader2, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { AppointmentItem } from "@/lib/phase4-mappers";
import { cancelPatientAppointmentFn, getPatientAppointmentsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/appointments")({
  head: () => ({
    meta: pageMeta("Appointments — Care", "Your upcoming and past doctor appointments."),
  }),
  component: AppointmentsPage,
});

function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await getPatientAppointmentsFn();
      setAppointments(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async (appointmentId: string) => {
    setCancellingId(appointmentId);
    try {
      const res = await cancelPatientAppointmentFn({ data: { appointmentId } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not cancel appointment.");
        return;
      }
      toast.info("Appointment cancelled");
      await load();
    } finally {
      setCancellingId(null);
    }
  };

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

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading appointments…
          </div>
        </Panel>
      ) : (
        <>
          <h2 className="mb-3 text-base font-semibold">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              Nothing booked yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((a) => (
                <AppointmentRow key={a.id} appointment={a} cancelling={cancellingId === a.id} onCancel={cancel} />
              ))}
            </ul>
          )}

          <h2 className="mb-3 mt-8 text-base font-semibold">Previous</h2>
          {past.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No past appointments yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {past.map((a) => (
                <AppointmentRow key={a.id} appointment={a} cancelling={false} onCancel={cancel} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function AppointmentRow({
  appointment,
  cancelling,
  onCancel,
}: {
  appointment: AppointmentItem;
  cancelling: boolean;
  onCancel: (id: string) => Promise<void>;
}) {
  const upcoming = appointment.status === "upcoming";
  return (
    <li className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{appointment.doctorName}</h3>
          <p className="text-sm text-muted-foreground">{appointment.specialization}</p>
        </div>
        <StatusBadge tone={upcoming ? "teal" : appointment.status === "completed" ? "green" : "gray"}>
          {upcoming ? "Upcoming" : appointment.status === "completed" ? "Completed" : "Cancelled"}
        </StatusBadge>
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
        <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-primary" />{appointment.dateLabel}</li>
        <li className="flex items-center gap-2"><Clock className="size-4 text-primary" />{appointment.time}</li>
        <li className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{appointment.clinic}</li>
      </ul>
      {appointment.reason && (
        <p className="mt-2 text-xs text-muted-foreground">Reason: {appointment.reason}</p>
      )}
      {upcoming && (
        <Button
          variant="outline"
          size="sm"
          disabled={cancelling}
          className="mt-4"
          onClick={() => void onCancel(appointment.id)}
        >
          {cancelling ? "Cancelling…" : "Cancel appointment"}
        </Button>
      )}
    </li>
  );
}

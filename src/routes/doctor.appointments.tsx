import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { AppointmentItem } from "@/lib/phase4-mappers";
import { getDoctorAppointmentsFn, updateDoctorAppointmentStatusFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/appointments")({
  head: () => ({
    meta: pageMeta("Appointments — Care for doctors", "Patient appointments at your clinic."),
  }),
  component: DoctorAppointmentsPage,
});

function DoctorAppointmentsPage() {
  const [verified, setVerified] = useState(true);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await getDoctorAppointmentsFn();
      setVerified(res.verified);
      setAppointments(res.appointments);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (appointmentId: string, status: "completed" | "cancelled") => {
    setUpdatingId(appointmentId);
    try {
      const res = await updateDoctorAppointmentStatusFn({ data: { appointmentId, status } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update appointment.");
        return;
      }
      toast.success(status === "completed" ? "Appointment marked completed" : "Appointment cancelled");
      await load();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Appointments"
        description={
          verified
            ? `${appointments.filter((a) => a.status === "upcoming").length} upcoming patient appointment(s).`
            : "Appointment management unlocks once an admin verifies your profile."
        }
      />

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading appointments…
          </div>
        </Panel>
      ) : !verified ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            Your doctor registration is pending admin verification. Verified doctors can view and manage patient bookings here.
          </p>
        </Panel>
      ) : appointments.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No appointments booked yet.</p>
        </Panel>
      ) : (
        <ul className="space-y-3">
          {appointments.map((appt) => {
            const upcoming = appt.status === "upcoming";
            return (
              <li key={appt.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">{appt.patientName ?? "Patient"}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarCheck className="size-4 text-primary" />
                        {appt.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-4 text-primary" />
                        {appt.time}
                      </span>
                      {appt.patientUid && (
                        <span className="font-mono text-xs font-semibold text-primary">{appt.patientUid}</span>
                      )}
                    </p>
                    {appt.reason && (
                      <p className="mt-1 text-xs text-muted-foreground">Reason: {appt.reason}</p>
                    )}
                  </div>
                  <StatusBadge tone={upcoming ? "teal" : appt.status === "completed" ? "green" : "gray"}>
                    {upcoming ? "Upcoming" : appt.status === "completed" ? "Completed" : "Cancelled"}
                  </StatusBadge>
                </div>
                {upcoming && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {appt.patientUid && (
                      <Button asChild variant="outline" size="sm">
                        <Link to="/doctor" search={{ uid: appt.patientUid }}>Open record with UID</Link>
                      </Button>
                    )}
                    <Button
                      variant="default"
                      size="sm"
                      disabled={updatingId === appt.id}
                      onClick={() => void setStatus(appt.id, "completed")}
                    >
                      <CheckCircle2 className="size-4" />
                      Mark completed
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={updatingId === appt.id}
                      onClick={() => void setStatus(appt.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

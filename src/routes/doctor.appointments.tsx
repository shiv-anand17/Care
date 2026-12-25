import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { doctorProfile, doctorSchedule } from "@/data/mock";
import { useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/doctor/appointments")({
  head: () => ({
    meta: pageMeta("Appointments — Care for doctors", "Today's patient appointments at your clinic."),
  }),
  component: DoctorAppointmentsPage,
});

function DoctorAppointmentsPage() {
  const { appointments, profile } = useDemoStore();
  const patientBookings = appointments.filter((a) => a.doctor === doctorProfile.name);

  return (
    <>
      <PageHeader title="Appointments" description={`${doctorSchedule.length} patients booked for today.`} />

      {patientBookings.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 text-base font-semibold">Patient portal bookings</h2>
          <ul className="space-y-3">
            {patientBookings.map((appt) => (
              <li key={appt.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold">{profile.name}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarCheck className="size-4 text-primary" />
                        {appt.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-4 text-primary" />
                        {appt.time}
                      </span>
                    </p>
                  </div>
                  <StatusBadge tone={appt.status === "upcoming" ? "teal" : appt.status === "completed" ? "green" : "gray"}>
                    {appt.status === "upcoming" ? "Upcoming" : appt.status === "completed" ? "Completed" : "Cancelled"}
                  </StatusBadge>
                </div>
                {appt.status === "upcoming" && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link to="/doctor" search={{ uid: profile.uid }}>Open record with UID</Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <h2 className="mb-3 text-base font-semibold">Today's clinic schedule</h2>
      <ul className="space-y-3">
        {doctorSchedule.map((slot) => (
          <li key={slot.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary">{slot.time}</p>
                <h3 className="truncate text-base font-semibold">{slot.patient}</h3>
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

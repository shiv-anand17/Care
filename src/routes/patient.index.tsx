import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, MapPin } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { ReminderList } from "@/components/dashboard/ReminderList";
import { Button } from "@/components/ui/button";
import type { Prescription } from "@/data/mock";
import { getPatientRecordsFn } from "@/lib/clinical.server";
import type { AppointmentItem, ReminderItem } from "@/lib/phase4-mappers";
import {
  getPatientAppointmentsFn,
  getPatientRemindersFn,
  togglePatientReminderFn,
} from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";
import { Route as PatientLayoutRoute } from "./patient";

export const Route = createFileRoute("/patient/")({
  head: () => ({
    meta: pageMeta("Patient dashboard — Care", "Your UID, next appointment, today's medicines and recent prescriptions."),
  }),
  component: PatientDashboard,
});

const linkClass = "text-sm font-medium text-primary transition-colors hover:text-primary-deep hover:underline";

function PatientDashboard() {
  const { user } = PatientLayoutRoute.useRouteContext();
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPatientAppointmentsFn(), getPatientRemindersFn(), getPatientRecordsFn()])
      .then(([appts, rems, recs]) => {
        if (cancelled) return;
        setAppointments(appts);
        setReminders(rems);
        setPrescriptions(recs.prescriptions);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleReminder = async (id: string, nextTaken: boolean) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, taken: nextTaken } : r)));
    const res = await togglePatientReminderFn({ data: { id, taken: nextTaken } });
    if (!res.ok) toast.error("Could not update reminder.");
  };

  const next = appointments.find((a) => a.status === "upcoming");
  const uid = user.patientProfile?.patientUid ?? "";

  return (
    <>
      <PageHeader
        title={`Hello, ${user.fullName.split(" ")[0] ?? ""}`}
        description="Here's what's happening with your health today."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-lift">
          <p className="text-sm opacity-85">Your Patient UID</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-widest sm:text-4xl">{uid || "—"}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed opacity-90">
            Tell your doctor this UID, then confirm the OTP we send you to open your records.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {uid && <CopyButton value={uid} label="Copy UID" variant="secondary" />}
            <Button asChild size="sm" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <Link to="/patient/access-log">See who has access</Link>
            </Button>
          </div>
        </section>

        <Panel
          title="Upcoming appointment"
          action={<Link to="/patient/appointments" className={linkClass}>View all</Link>}
        >
          {next ? (
            <div>
              <p className="text-lg font-semibold">{next.doctorName}</p>
              <p className="text-sm text-muted-foreground">{next.specialization}</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-primary" />{next.dateLabel}</li>
                <li className="flex items-center gap-2"><Clock className="size-4 text-primary" />{next.time}</li>
                <li className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{next.clinic}</li>
              </ul>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">You have no upcoming appointments.</p>
              <Button asChild className="mt-4"><Link to="/patient/doctors">Find a doctor</Link></Button>
            </div>
          )}
        </Panel>

        <Panel
          title="Today's medicine reminders"
          action={<Link to="/patient/reminders" className={linkClass}>Manage</Link>}
        >
          <ReminderList reminders={reminders} onToggle={(id, taken) => void handleToggleReminder(id, taken)} />
        </Panel>

        <Panel
          title="Recent prescriptions"
          action={<Link to="/patient/records" className={linkClass}>All records</Link>}
        >
          {prescriptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No prescriptions recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {prescriptions.slice(0, 3).map((p) => (
                <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.diagnosis}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.doctor} · {p.medicines.length} medicine{p.medicines.length === 1 ? "" : "s"}</p>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">{p.date}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {prescriptions[0] && (
        <div className="mt-5">
          <h2 className="mb-3 text-base font-semibold">Latest prescription</h2>
          <PrescriptionCard prescription={prescriptions[0]} />
        </div>
      )}
    </>
  );
}

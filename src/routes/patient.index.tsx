import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, MapPin } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { PrescriptionCard } from "@/components/dashboard/PrescriptionCard";
import { ReminderList } from "@/components/dashboard/ReminderList";
import { Button } from "@/components/ui/button";
import { patientProfile } from "@/data/mock";
import { useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/")({
  head: () => ({
    meta: pageMeta("Patient dashboard — MediSphere", "Your UID, next appointment, today's medicines and recent prescriptions."),
  }),
  component: PatientDashboard,
});

const linkClass = "text-sm font-medium text-primary transition-colors hover:text-primary-deep hover:underline";

function PatientDashboard() {
  const { appointments, reminders, prescriptions } = useDemoStore();
  const next = appointments.find((a) => a.status === "upcoming");

  return (
    <>
      <PageHeader
        title={`Hello, ${patientProfile.name.split(" ")[0] ?? ""}`}
        description="Here's what's happening with your health today."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-lift">
          <p className="text-sm opacity-85">Your Patient UID</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-widest sm:text-4xl">{patientProfile.uid}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed opacity-90">
            Tell your doctor this UID, then confirm the OTP we send you to open your records.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <CopyButton value={patientProfile.uid} label="Copy UID" variant="secondary" />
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
              <p className="text-lg font-semibold">{next.doctor}</p>
              <p className="text-sm text-muted-foreground">{next.specialization}</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-primary" />{next.date}</li>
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
          <ReminderList reminders={reminders} />
        </Panel>

        <Panel
          title="Recent prescriptions"
          action={<Link to="/patient/records" className={linkClass}>All records</Link>}
        >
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

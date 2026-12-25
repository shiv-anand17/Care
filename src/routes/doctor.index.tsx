import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { PatientRecordView } from "@/components/doctor/PatientRecordView";
import { UidAccessCard, type VerifiedAccessSession } from "@/components/doctor/UidAccessCard";
import type { AppointmentItem } from "@/lib/phase4-mappers";
import { getDoctorAppointmentsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";
import { Route as DoctorLayoutRoute } from "./doctor";

type DoctorSearch = { uid?: string };

export const Route = createFileRoute("/doctor/")({
  validateSearch: (search: Record<string, unknown>): DoctorSearch => {
    const uid = search["uid"];
    return typeof uid === "string" && uid ? { uid: uid.slice(0, 12) } : {};
  },
  head: () => ({
    meta: pageMeta("Doctor dashboard — Care", "Open a patient's record with UID and OTP, then write a prescription."),
  }),
  component: DoctorDashboard,
});

function DoctorDashboard() {
  const { uid = "" } = Route.useSearch();
  const { user } = DoctorLayoutRoute.useRouteContext();
  const [activeSession, setActiveSession] = useState<VerifiedAccessSession | null>(null);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    getDoctorAppointmentsFn()
      .then((res) => {
        if (!cancelled) setAppointments(res.appointments.filter((a) => a.status === "upcoming"));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const spec = user.doctorProfile?.specialization ?? "Doctor";
  const clinic = user.doctorProfile?.clinicName ?? "";
  const city = user.doctorProfile?.city ?? "";

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.fullName}`}
        description={[spec, clinic, city].filter(Boolean).join(" · ")}
      />

      {activeSession ? (
        <PatientRecordView
          uid={activeSession.uid}
          sessionId={activeSession.sessionId}
          expiresAt={activeSession.expiresAt}
          onClose={() => setActiveSession(null)}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <UidAccessCard
            key={uid}
            initialUid={uid}
            onVerified={(session) => {
              setActiveSession(session);
              toast.success("OTP confirmed. 20-minute record access started.");
            }}
          />
          <Panel
            title="Upcoming appointments"
            action={
              <Link to="/doctor/appointments" className="text-sm font-medium text-primary transition-colors hover:underline">
                View all
              </Link>
            }
          >
            {appointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming appointments.</p>
            ) : (
              <ul className="divide-y divide-border">
                {appointments.slice(0, 4).map((appt) => (
                  <li key={appt.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{appt.patientName ?? "Patient"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {appt.dateLabel} · {appt.time}{appt.reason ? ` · ${appt.reason}` : ""}
                      </p>
                    </div>
                    <StatusBadge tone="teal">Upcoming</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

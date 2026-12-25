import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { PatientRecordView } from "@/components/doctor/PatientRecordView";
import { UidAccessCard, type VerifiedAccessSession } from "@/components/doctor/UidAccessCard";
import { doctorSchedule } from "@/data/mock";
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
  const waiting = doctorSchedule.filter((s) => s.status !== "Done");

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
            title="Today's appointments"
            action={
              <Link to="/doctor/appointments" className="text-sm font-medium text-primary transition-colors hover:underline">
                View all
              </Link>
            }
          >
            <ul className="divide-y divide-border">
              {waiting.slice(0, 4).map((slot) => (
                <li key={slot.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{slot.patient}</p>
                    <p className="truncate text-xs text-muted-foreground">{slot.time} · {slot.reason}</p>
                  </div>
                  <StatusBadge tone={slot.status === "Waiting" ? "amber" : "teal"}>{slot.status}</StatusBadge>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}

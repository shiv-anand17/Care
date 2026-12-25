import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { BookingDialog } from "@/components/patient/BookingDialog";
import { DemoNotice } from "@/components/patient/DemoNotice";
import { DoctorCard } from "@/components/patient/DoctorCard";
import { Button } from "@/components/ui/button";
import type { MedicalHistory } from "@/data/patient-mock";
import { getPatientHistoryFn } from "@/lib/clinical.server";
import { emptyHistory } from "@/lib/clinical-mappers";
import { recommendVerifiedDoctors, type DirectoryDoctor } from "@/lib/phase4-mappers";
import { getVerifiedDoctorsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/recommended")({
  head: () => ({
    meta: pageMeta("Recommended doctors — Care", "Verified doctors suggested from your medical history."),
  }),
  component: RecommendedPage,
});

function RecommendedPage() {
  const [history, setHistory] = useState<MedicalHistory>(emptyHistory);
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<DirectoryDoctor | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPatientHistoryFn(), getVerifiedDoctorsFn()])
      .then(([histRes, docsRes]) => {
        if (cancelled) return;
        setHistory(histRes.history);
        setDoctors(docsRes);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const recommendations = recommendVerifiedDoctors(history, doctors);

  return (
    <>
      <PageHeader title="Recommended Doctors" description="Verified doctors whose speciality matches your medical history." />
      <DemoNotice>
        These suggestions use simple keyword rules on your recorded medical history, not AI diagnosis.{" "}
        <Link to="/patient/doctors" search={{}} className="font-semibold underline underline-offset-4">Search all verified doctors</Link>
      </DemoNotice>

      {loading ? (
        <Panel>
          <div className="flex h-28 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Checking your medical history…
          </div>
        </Panel>
      ) : recommendations.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            Add your conditions, allergies or medications and we will suggest relevant verified doctors.
          </p>
          <Button asChild className="mt-4"><Link to="/patient/history">Add medical history</Link></Button>
        </Panel>
      ) : (
        <div className="space-y-5">
          {recommendations.map((group) => (
            <Panel key={group.specialization} title={`Suggested speciality: ${group.specialization}`}>
              <p className="mb-4 text-sm text-muted-foreground">Based on your history: {group.reasons.join("; ")}</p>
              {group.doctors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No verified doctors for this speciality yet.</p>
              ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                  {group.doctors.map((doctor) => (
                    <DoctorCard key={doctor.id} doctor={doctor} onBook={setBooking} />
                  ))}
                </ul>
              )}
            </Panel>
          ))}
        </div>
      )}

      <BookingDialog doctor={booking} onClose={() => setBooking(null)} />
    </>
  );
}

import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { BookingDialog } from "@/components/patient/BookingDialog";
import { DemoNotice } from "@/components/patient/DemoNotice";
import { DoctorCard } from "@/components/patient/DoctorCard";
import { Button } from "@/components/ui/button";
import { nearbyDoctors, type NearbyDoctor } from "@/data/mock";
import type { MedicalHistory } from "@/data/patient-mock";
import { getPatientHistoryFn } from "@/lib/clinical.server";
import { emptyHistory } from "@/lib/clinical-mappers";
import { recommendDoctors } from "@/lib/recommendations";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/recommended")({
  head: () => ({
    meta: pageMeta("Recommended doctors — Care", "Verified doctors suggested from your medical history."),
  }),
  component: RecommendedPage,
});

function RecommendedPage() {
  const [history, setHistory] = useState<MedicalHistory>(emptyHistory);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<NearbyDoctor | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPatientHistoryFn()
      .then((res) => {
        if (!cancelled) setHistory(res.history);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const recommendations = recommendDoctors(history, nearbyDoctors);

  return (
    <>
      <PageHeader title="Recommended Doctors" description="Verified doctors whose speciality matches your medical history." />
      <DemoNotice>
        Demo only. These suggestions come from simple keyword rules on your medical history, not real AI. They are
        optional ideas, not a diagnosis.{" "}
        <Link to="/patient/doctors" search={{}} className="font-semibold underline underline-offset-4">Search for a doctor yourself</Link>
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

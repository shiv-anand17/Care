import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/parts";
import { BookingDialog } from "@/components/patient/BookingDialog";
import { EmptyState } from "@/components/patient/DemoNotice";
import { DoctorCard } from "@/components/patient/DoctorCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nearbyDoctors, type NearbyDoctor } from "@/data/mock";
import { pageMeta } from "@/lib/seo";

type DoctorSearch = { q?: string; spec?: string };

const specialities = [...new Set(nearbyDoctors.map((d) => d.specialization))].sort();

export const Route = createFileRoute("/patient/doctors")({
  validateSearch: (search: Record<string, unknown>): DoctorSearch => {
    const result: DoctorSearch = {};
    const q = search["q"];
    const spec = specialities.find((s) => s === search["spec"]);
    if (typeof q === "string" && q.trim()) result.q = q.slice(0, 80);
    if (spec) result.spec = spec;
    return result;
  },
  head: () => ({
    meta: pageMeta("Doctor search — Care", "Search doctors by name, speciality, registration number or hospital and book a slot."),
  }),
  component: FindDoctorsPage,
});

function FindDoctorsPage() {
  const { q = "", spec } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [booking, setBooking] = useState<NearbyDoctor | null>(null);

  const setSearch = (next: { q: string; spec: string | undefined }) => {
    const search: DoctorSearch = {};
    if (next.q) search.q = next.q;
    if (next.spec) search.spec = next.spec;
    void navigate({ to: ".", search, replace: true });
  };

  const term = q.trim().toLowerCase();
  const doctors = nearbyDoctors
    .filter((d) => !spec || d.specialization === spec)
    .filter((d) => !term || `${d.name} ${d.specialization} ${d.clinic} ${d.area} ${d.registrationNumber}`.toLowerCase().includes(term))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return (
    <>
      <PageHeader title="Doctor Search" description="Find a doctor by name, speciality, registration number or hospital." />

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search doctors"
            placeholder="Name, registration no. or hospital"
            value={q}
            onChange={(event) => setSearch({ q: event.target.value, spec })}
            className="h-11 bg-card pl-10"
          />
        </div>
        <Select value={spec ?? "all"} onValueChange={(value) => setSearch({ q, spec: value === "all" ? undefined : value })}>
          <SelectTrigger aria-label="Filter by speciality" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All specialities</SelectItem>
            {specialities.map((option) => (
              <SelectItem key={option} value={option}>{option}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        Not sure who to see?{" "}
        <Link to="/patient/recommended" className="font-medium text-primary underline-offset-4 hover:underline">
          See doctors suggested from your medical history
        </Link>
      </p>

      {doctors.length === 0 ? (
        <EmptyState>No doctors match your search. Try another name or speciality.</EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} onBook={setBooking} />
          ))}
        </ul>
      )}

      <BookingDialog doctor={booking} onClose={() => setBooking(null)} />
    </>
  );
}

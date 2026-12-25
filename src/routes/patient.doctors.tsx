import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Search } from "lucide-react";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { BookingDialog } from "@/components/patient/BookingDialog";
import { EmptyState } from "@/components/patient/DemoNotice";
import { DoctorCard } from "@/components/patient/DoctorCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DirectoryDoctor } from "@/lib/phase4-mappers";
import { getVerifiedDoctorsFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

type DoctorSearch = { q?: string; spec?: string };

export const Route = createFileRoute("/patient/doctors")({
  validateSearch: (search: Record<string, unknown>): DoctorSearch => {
    const result: DoctorSearch = {};
    const q = search["q"];
    const spec = search["spec"];
    if (typeof q === "string" && q.trim()) result.q = q.slice(0, 80);
    if (typeof spec === "string" && spec.trim()) result.spec = spec.slice(0, 80);
    return result;
  },
  head: () => ({
    meta: pageMeta("Doctor search — Care", "Search verified doctors by name, speciality, registration number or hospital and book a slot."),
  }),
  component: FindDoctorsPage,
});

function FindDoctorsPage() {
  const { q = "", spec } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [allDoctors, setAllDoctors] = useState<DirectoryDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<DirectoryDoctor | null>(null);

  useEffect(() => {
    let cancelled = false;
    getVerifiedDoctorsFn()
      .then((docs) => {
        if (!cancelled) setAllDoctors(docs);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const specialities = useMemo(
    () => [...new Set(allDoctors.map((d) => d.specialization))].sort(),
    [allDoctors],
  );

  const setSearch = (next: { q: string; spec: string | undefined }) => {
    const search: DoctorSearch = {};
    if (next.q) search.q = next.q;
    if (next.spec) search.spec = next.spec;
    void navigate({ to: ".", search, replace: true });
  };

  const term = q.trim().toLowerCase();
  const doctors = allDoctors
    .filter((d) => !spec || d.specialization === spec)
    .filter((d) =>
      !term ||
      `${d.name} ${d.specialization} ${d.clinic} ${d.area} ${d.city} ${d.registrationNumber}`
        .toLowerCase()
        .includes(term),
    );

  return (
    <>
      <PageHeader title="Doctor Search" description="Find verified doctors by name, speciality, registration number or clinic." />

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

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading verified doctors…
          </div>
        </Panel>
      ) : doctors.length === 0 ? (
        <EmptyState>
          {allDoctors.length === 0
            ? "No verified doctors are registered yet."
            : "No doctors match your search. Try another name or speciality."}
        </EmptyState>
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

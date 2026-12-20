import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, CalendarPlus, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { nearbyDoctors, type NearbyDoctor } from "@/data/mock";
import { addAppointment } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

type DoctorSearch = { q?: string };

export const Route = createFileRoute("/patient/doctors")({
  validateSearch: (search: Record<string, unknown>): DoctorSearch => {
    const q = search["q"];
    return typeof q === "string" && q.trim() ? { q: q.slice(0, 80) } : {};
  },
  head: () => ({
    meta: pageMeta("Find doctors — MediSphere", "Search nearby doctors and OPDs and book a slot."),
  }),
  component: FindDoctorsPage,
});

function FindDoctorsPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [selected, setSelected] = useState<NearbyDoctor | null>(null);
  const [slot, setSlot] = useState("");

  const term = q.trim().toLowerCase();
  const doctors = nearbyDoctors
    .filter((d) => !term || `${d.name} ${d.specialization} ${d.clinic} ${d.area}`.toLowerCase().includes(term))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const openBooking = (doctor: NearbyDoctor) => {
    setSelected(doctor);
    setSlot(doctor.slots[0] ?? "");
  };

  const confirm = async () => {
    if (!selected || !slot) return;
    const [date = slot, time = ""] = slot.split(", ");
    addAppointment({
      id: `AP-${Date.now().toString().slice(-5)}`,
      doctor: selected.name,
      specialization: selected.specialization,
      clinic: `${selected.clinic}, ${selected.area}`,
      date,
      time,
      status: "upcoming",
    });
    toast.success(`Booked with ${selected.name}`);
    setSelected(null);
    await navigate({ to: "/patient/appointments" });
  };

  return (
    <>
      <PageHeader title="Find Doctors" description="Doctors and OPDs near you, closest first." />

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search doctors"
          placeholder="Search by name, speciality or area"
          value={q}
          onChange={(event) => {
            const value = event.target.value;
            void navigate({ to: ".", search: value ? { q: value } : {}, replace: true });
          }}
          className="h-12 bg-card pl-10"
        />
      </div>

      {doctors.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No doctors match "{q}". Try another name or speciality.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {doctors.map((doctor) => (
            <li key={doctor.id} className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold">{doctor.name}</h2>
                  <p className="text-sm text-primary">{doctor.specialization}</p>
                </div>
                {doctor.opd && <StatusBadge tone="teal">OPD</StatusBadge>}
              </div>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Building2 className="size-4 shrink-0" />{doctor.clinic}</li>
                <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0" />{doctor.area} · {doctor.distanceKm} km away</li>
              </ul>
              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="min-w-0 text-xs text-muted-foreground">
                  Next slot <span className="block text-sm font-semibold text-foreground">{doctor.nextSlot}</span>
                </p>
                <Button onClick={() => openBooking(doctor)} className="shrink-0">
                  <CalendarPlus className="size-4" />
                  Book
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Book with {selected?.name}</DialogTitle>
            <DialogDescription>
              {selected?.specialization} · {selected?.clinic}. Choose a time.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {(selected?.slots ?? []).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={slot === option}
                onClick={() => setSlot(option)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors",
                  slot === option ? "border-primary bg-accent text-accent-foreground" : "border-border hover:bg-secondary",
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={confirm}>Confirm booking</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

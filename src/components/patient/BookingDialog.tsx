import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { addDays, format } from "date-fns";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DirectoryDoctor } from "@/lib/phase4-mappers";
import { bookAppointmentFn, getDoctorBookedSlotsFn } from "@/lib/phase4.server";
import { cn } from "@/lib/utils";

type BookingDialogProps = { doctor: DirectoryDoctor | null; onClose: () => void };

const chip = "rounded-full border px-4 py-2 text-sm font-medium transition-colors";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border bg-card hover:bg-secondary";

/** Doctor details plus a date and time picker backed by Supabase appointments. */
export function BookingDialog({ doctor, onClose }: BookingDialogProps) {
  const navigate = useNavigate();
  const [dateIso, setDateIso] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [bookedSlots, setBookedSlots] = useState<Array<{ dateIso: string; time: string }>>([]);
  const [saving, setSaving] = useState(false);

  const dates = useMemo(() => {
    if (!doctor) return [];
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i + 1);
      return { iso: format(d, "yyyy-MM-dd"), label: format(d, "dd MMM") };
    });
  }, [doctor]);

  useEffect(() => {
    setDateIso(dates[0]?.iso ?? "");
    setTime("");
    setReason("");
    if (!doctor) {
      setBookedSlots([]);
      return;
    }
    let cancelled = false;
    getDoctorBookedSlotsFn({ data: { doctorId: doctor.id } })
      .then((slots) => {
        if (!cancelled) setBookedSlots(slots);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [doctor, dates]);

  const isTaken = (slot: string) =>
    bookedSlots.some((b) => b.dateIso === dateIso && b.time === slot);

  const confirm = async () => {
    if (!doctor || !dateIso || !time) return;
    setSaving(true);
    try {
      const res = await bookAppointmentFn({
        data: { doctorId: doctor.id, dateIso, time, reason: reason.trim() },
      });
      if (!res.ok) {
        toast.error(res.error);
        const refreshed = await getDoctorBookedSlotsFn({ data: { doctorId: doctor.id } }).catch(() => []);
        setBookedSlots(refreshed);
        return;
      }
      toast.success(`Booked with ${doctor.name}`);
      onClose();
      await navigate({ to: "/patient/appointments" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={doctor !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book with {doctor?.name}</DialogTitle>
          <DialogDescription>
            {doctor?.specialization} · {doctor?.qualifications} · {doctor?.experienceYears} years of experience.{" "}
            {doctor?.clinic}, {doctor?.area}. Consultation fee ₹{doctor?.fee}.
          </DialogDescription>
        </DialogHeader>

        <div>
          <p className="mb-2 text-sm font-semibold">Choose a date</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Date">
            {dates.map((option) => (
              <button
                key={option.iso}
                type="button"
                aria-pressed={dateIso === option.iso}
                onClick={() => {
                  setDateIso(option.iso);
                  setTime("");
                }}
                className={cn(chip, dateIso === option.iso ? chipOn : chipOff)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Choose a time</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Time">
            {(doctor?.times ?? []).map((slot) => {
              const taken = isTaken(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={taken}
                  aria-pressed={time === slot}
                  onClick={() => setTime(slot)}
                  className={cn(chip, time === slot ? chipOn : chipOff, taken && "cursor-not-allowed line-through opacity-50")}
                >
                  {slot}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Crossed-out times are already booked.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="booking-reason">Reason for visit (optional)</Label>
          <Input
            id="booking-reason"
            value={reason}
            maxLength={160}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Follow-up checkup"
            className="h-10"
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void confirm()} disabled={!time || saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? "Booking…" : "Confirm booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

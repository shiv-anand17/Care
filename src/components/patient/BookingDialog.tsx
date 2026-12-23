import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { addDays, format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { NearbyDoctor } from "@/data/mock";
import { addAppointment, useDemoStore } from "@/lib/demo-store";
import { newId } from "@/lib/format";
import { cn } from "@/lib/utils";

type BookingDialogProps = { doctor: NearbyDoctor | null; onClose: () => void };

const chip = "rounded-full border px-4 py-2 text-sm font-medium transition-colors";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border bg-card hover:bg-secondary";

/** Doctor details plus a date and time picker. Opens when a doctor is passed in. */
export function BookingDialog({ doctor, onClose }: BookingDialogProps) {
  const navigate = useNavigate();
  const { appointments } = useDemoStore();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  // The next seven days, worked out when the dialog opens.
  const dates = useMemo(() => {
    if (!doctor) return [];
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => format(addDays(today, i + 1), "dd MMM yyyy"));
  }, [doctor]);

  useEffect(() => {
    setDate(dates[0] ?? "");
    setTime("");
  }, [dates]);

  const isTaken = (slot: string) =>
    appointments.some((a) => a.status === "upcoming" && a.doctor === doctor?.name && a.date === date && a.time === slot);

  const confirm = async () => {
    if (!doctor || !date || !time) return;
    addAppointment({
      id: newId("AP"),
      doctor: doctor.name,
      specialization: doctor.specialization,
      clinic: `${doctor.clinic}, ${doctor.area}`,
      date,
      time,
      status: "upcoming",
    });
    toast.success(`Booked with ${doctor.name}`);
    onClose();
    await navigate({ to: "/patient/appointments" });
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
                key={option}
                type="button"
                aria-pressed={date === option}
                onClick={() => {
                  setDate(option);
                  setTime("");
                }}
                className={cn(chip, date === option ? chipOn : chipOff)}
              >
                {option.slice(0, 6)}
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
          <p className="mt-2 text-xs text-muted-foreground">Crossed-out times are ones you have already booked.</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={confirm} disabled={!time}>Confirm booking</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

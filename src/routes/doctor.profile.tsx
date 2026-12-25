import { useState, type FormEvent } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Clock, Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { specializations } from "@/data/mock";
import { normalizeTimeSlots, STANDARD_TIME_SLOTS } from "@/lib/phase5-mappers";
import { updateDoctorProfileFn } from "@/lib/phase5.server";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Route as DoctorLayoutRoute } from "./doctor";

export const Route = createFileRoute("/doctor/profile")({
  head: () => ({
    meta: pageMeta("Profile & availability — Care for doctors", "Manage your clinic details, fee and appointment slots."),
  }),
  component: DoctorProfilePage,
});

function DoctorProfilePage() {
  const { user } = DoctorLayoutRoute.useRouteContext();
  const router = useRouter();
  const dp = user.doctorProfile;

  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [specialization, setSpecialization] = useState(dp?.specialization ?? specializations[0] ?? "General Physician");
  const [qualifications, setQualifications] = useState(dp?.qualifications ?? "");
  const [experienceYears, setExperienceYears] = useState(String(dp?.experienceYears ?? 0));
  const [clinicName, setClinicName] = useState(dp?.clinicName ?? "");
  const [city, setCity] = useState(dp?.city ?? "");
  const [area, setArea] = useState(dp?.area ?? "");
  const [fee, setFee] = useState(String(dp?.fee ?? 500));
  const [availableTimes, setAvailableTimes] = useState<string[]>(
    dp?.availableTimes && dp.availableTimes.length > 0
      ? dp.availableTimes
      : ["10:00 AM", "11:30 AM", "04:00 PM", "06:30 PM"],
  );
  const [customSlot, setCustomSlot] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleStandardSlot = (slot: string) => {
    setAvailableTimes((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : normalizeTimeSlots([...prev, slot]),
    );
  };

  const addCustomSlot = () => {
    const normalized = normalizeTimeSlots([...availableTimes, customSlot]);
    if (normalized.length === availableTimes.length) {
      toast.error("Enter a valid new slot like 08:30 AM or 07:30 PM.");
      return;
    }
    setAvailableTimes(normalized);
    setCustomSlot("");
  };

  const removeSlot = (slot: string) => {
    setAvailableTimes((prev) => prev.filter((s) => s !== slot));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await updateDoctorProfileFn({
        data: {
          fullName,
          phone,
          specialization,
          qualifications,
          experienceYears: Number(experienceYears || 0),
          clinicName,
          city,
          area,
          fee: Number(fee || 0),
          availableTimes,
        },
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update profile.");
        return;
      }
      await router.invalidate();
      toast.success("Doctor profile & availability saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Profile & Availability"
        description="Update your clinic details, consultation fee, and appointment time slots."
        action={
          <StatusBadge tone={dp?.verified ? "green" : "amber"}>
            {dp?.verified ? "Verified doctor" : "Verification pending"}
          </StatusBadge>
        }
      />

      <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
        <Panel title="Professional & Clinic Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doc-name">Full name</Label>
              <Input id="doc-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-email">Email</Label>
              <Input id="doc-email" value={user.email} disabled className="h-11 bg-secondary" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-phone">Phone</Label>
              <Input id="doc-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-reg">Registration number</Label>
              <Input id="doc-reg" value={dp?.registrationNumber ?? ""} disabled className="h-11 bg-secondary font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-spec">Specialization</Label>
              <Select value={specialization} onValueChange={setSpecialization}>
                <SelectTrigger id="doc-spec" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {specializations.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-qual">Qualifications</Label>
              <Input
                id="doc-qual"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g. MBBS, MD (General Medicine)"
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-exp">Experience (years)</Label>
              <Input
                id="doc-exp"
                type="number"
                min={0}
                max={80}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-fee">Consultation fee (₹)</Label>
              <Input
                id="doc-fee"
                type="number"
                min={0}
                max={100000}
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="doc-clinic">Clinic or hospital name</Label>
              <Input
                id="doc-clinic"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-area">Area / locality</Label>
              <Input
                id="doc-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Baner"
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-city">City</Label>
              <Input id="doc-city" value={city} onChange={(e) => setCity(e.target.value)} className="h-11" />
            </div>
          </div>
        </Panel>

        <Panel title="Daily Appointment Time Slots">
          <p className="mb-3 text-sm text-muted-foreground">
            Patients see these slots when booking with you. Select standard slots or add custom times.
          </p>
          <div className="flex flex-wrap gap-2">
            {STANDARD_TIME_SLOTS.map((slot) => {
              const active = availableTimes.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStandardSlot(slot)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-secondary",
                  )}
                >
                  <Clock className="size-3.5" />
                  {slot}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Input
              aria-label="Custom time slot"
              value={customSlot}
              onChange={(e) => setCustomSlot(e.target.value)}
              placeholder="Custom slot e.g. 08:30 AM"
              className="h-10 max-w-xs"
            />
            <Button type="button" variant="outline" className="h-10" onClick={addCustomSlot}>
              <Plus className="size-4" />
              Add slot
            </Button>
          </div>

          {availableTimes.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Active slots ({availableTimes.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {availableTimes.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1.5 text-xs font-semibold text-accent-foreground"
                  >
                    {slot}
                    <button
                      type="button"
                      aria-label={`Remove ${slot}`}
                      onClick={() => removeSlot(slot)}
                      className="rounded-full p-0.5 hover:bg-primary hover:text-primary-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : "Save profile & availability"}
        </Button>
      </form>
    </>
  );
}

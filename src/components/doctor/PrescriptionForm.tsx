import { useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Medicine } from "@/data/mock";
import { createDoctorConsultationAndPrescriptionFn } from "@/lib/clinical.server";

const emptyMedicine: Medicine = { name: "", dosage: "", frequency: "", duration: "" };

const medicineFields: { key: keyof Medicine; label: string; placeholder: string }[] = [
  { key: "name", label: "Medicine", placeholder: "Paracetamol 650 mg" },
  { key: "dosage", label: "Dosage", placeholder: "1 tablet" },
  { key: "frequency", label: "Frequency", placeholder: "Twice a day" },
  { key: "duration", label: "Duration", placeholder: "5 days" },
];

type PrescriptionFormProps = {
  sessionId: string;
  patientName: string;
  onSaved?: () => Promise<void>;
};

/** Consultation & Prescription form saved directly to Supabase during an active consent session. */
export function PrescriptionForm({ sessionId, patientName, onSaved }: PrescriptionFormProps) {
  const [reason, setReason] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([emptyMedicine]);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ diagnosis?: string; medicines?: string }>({});
  const [saving, setSaving] = useState(false);

  const updateMedicine = (index: number, key: keyof Medicine, value: string) => {
    setMedicines((prev) => prev.map((m, i) => (i === index ? { ...m, [key]: value.slice(0, 80) } : m)));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const filled = medicines.filter((m) => m.name.trim());
    const found: { diagnosis?: string; medicines?: string } = {};
    if (!diagnosis.trim()) found.diagnosis = "Add a diagnosis";
    if (filled.length === 0) found.medicines = "Add at least one medicine";
    setErrors(found);
    if (found.diagnosis || found.medicines) return;

    setSaving(true);
    try {
      const res = await createDoctorConsultationAndPrescriptionFn({
        data: {
          sessionId,
          reason: reason.trim(),
          diagnosis: diagnosis.trim(),
          clinicalNotes: clinicalNotes.trim(),
          medicines: filled.map((m) => ({
            name: m.name.trim(),
            dosage: m.dosage.trim() || "As directed",
            frequency: m.frequency.trim() || "As directed",
            duration: m.duration.trim() || "As directed",
          })),
          adviceNotes: notes.trim(),
        },
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      setReason("");
      setDiagnosis("");
      setClinicalNotes("");
      setMedicines([emptyMedicine]);
      setNotes("");
      toast.success(`Prescription ${res.rxCode} saved to ${patientName}'s record`);
      if (onSaved) await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save prescription.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="diagnosis">Diagnosis</Label>
          <Input
            id="diagnosis"
            value={diagnosis}
            maxLength={240}
            onChange={(event) => setDiagnosis(event.target.value)}
            placeholder="e.g. Viral fever with sore throat"
            aria-invalid={Boolean(errors.diagnosis)}
            className="h-11"
          />
          {errors.diagnosis && <p role="alert" className="text-xs font-medium text-destructive">{errors.diagnosis}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="visit-reason">Reason for visit (optional)</Label>
          <Input
            id="visit-reason"
            value={reason}
            maxLength={160}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Fever for 2 days"
            className="h-11"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="clinical-notes">Clinical notes (optional)</Label>
        <Textarea
          id="clinical-notes"
          value={clinicalNotes}
          maxLength={800}
          onChange={(event) => setClinicalNotes(event.target.value)}
          placeholder="Vitals, examination findings, observations…"
          rows={2}
        />
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">Medicines</p>
        {medicines.map((medicine, index) => (
          <fieldset key={index} className="rounded-xl border border-border bg-secondary/60 p-3">
            <legend className="sr-only">Medicine {index + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {medicineFields.map(({ key, label, placeholder }) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`med-${index}-${key}`} className="text-xs text-muted-foreground">{label}</Label>
                  <Input
                    id={`med-${index}-${key}`}
                    value={medicine[key]}
                    onChange={(event) => updateMedicine(index, key, event.target.value)}
                    placeholder={placeholder}
                    className="h-10 bg-card"
                  />
                </div>
              ))}
            </div>
            {medicines.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 text-muted-foreground"
                onClick={() => setMedicines((prev) => prev.filter((_, i) => i !== index))}
              >
                <Trash2 className="size-4" />
                Remove
              </Button>
            )}
          </fieldset>
        ))}
        {errors.medicines && <p role="alert" className="text-xs font-medium text-destructive">{errors.medicines}</p>}
        <Button type="button" variant="outline" size="sm" onClick={() => setMedicines((prev) => [...prev, emptyMedicine])}>
          <Plus className="size-4" />
          Add medicine
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Advice and notes</Label>
        <Textarea
          id="notes"
          value={notes}
          maxLength={500}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Rest, fluids, follow-up in 5 days…"
          rows={3}
        />
      </div>

      <Button type="submit" size="lg" disabled={saving} className="h-12 w-full sm:w-auto">
        {saving && <Loader2 className="size-5 animate-spin" />}
        {saving ? "Saving…" : "Save consultation & prescription"}
      </Button>
    </form>
  );
}

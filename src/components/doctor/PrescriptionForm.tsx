import { useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { doctorProfile, type Medicine } from "@/data/mock";
import { addPrescription } from "@/lib/demo-store";

const emptyMedicine: Medicine = { name: "", dosage: "", frequency: "", duration: "" };

const medicineFields: { key: keyof Medicine; label: string; placeholder: string }[] = [
  { key: "name", label: "Medicine", placeholder: "Paracetamol 650 mg" },
  { key: "dosage", label: "Dosage", placeholder: "1 tablet" },
  { key: "frequency", label: "Frequency", placeholder: "Twice a day" },
  { key: "duration", label: "Duration", placeholder: "5 days" },
];

/** "Write Prescription" form. Saving adds it to the patient's record in the demo. */
export function PrescriptionForm({ patientUid, patientName }: { patientUid: string; patientName: string }) {
  const [diagnosis, setDiagnosis] = useState("");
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
    await new Promise((resolve) => setTimeout(resolve, 800));
    addPrescription({
      id: `RX-${Date.now().toString().slice(-4)}`,
      patientUid,
      date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      doctor: doctorProfile.name,
      specialization: doctorProfile.specialization,
      clinic: doctorProfile.clinic,
      diagnosis: diagnosis.trim(),
      medicines: filled.map((m) => ({
        name: m.name.trim(),
        dosage: m.dosage.trim() || "As directed",
        frequency: m.frequency.trim() || "As directed",
        duration: m.duration.trim() || "As directed",
      })),
      notes: notes.trim(),
    });
    setSaving(false);
    setDiagnosis("");
    setMedicines([emptyMedicine]);
    setNotes("");
    toast.success(`Prescription saved to ${patientName}'s record`);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="diagnosis">Diagnosis</Label>
        <Input
          id="diagnosis"
          value={diagnosis}
          maxLength={160}
          onChange={(event) => setDiagnosis(event.target.value)}
          placeholder="e.g. Viral fever with sore throat"
          aria-invalid={Boolean(errors.diagnosis)}
          className="h-11"
        />
        {errors.diagnosis && <p role="alert" className="text-xs font-medium text-destructive">{errors.diagnosis}</p>}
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
        {saving ? "Saving…" : "Save prescription"}
      </Button>
    </form>
  );
}

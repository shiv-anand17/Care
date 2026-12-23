import type { Prescription } from "@/data/mock";
import type { LockerDocument, MedicalHistory, PatientProfile, SummaryItem } from "@/data/patient-mock";
import { formatDate } from "@/lib/format";

type SummaryInput = {
  profile: PatientProfile;
  history: MedicalHistory;
  documents: LockerDocument[];
  prescriptions: Prescription[];
};

const listOr = (items: string[], empty: string) => (items.length > 0 ? items.join("; ") : empty);

/**
 * Builds the sample health summary from what the patient has entered and uploaded.
 * It only rearranges that information: nothing is analysed and nothing is a diagnosis.
 */
export function buildSummary({ profile, history, documents, prescriptions }: SummaryInput): SummaryItem[] {
  const reports = documents.filter((d) => d.category !== "Prescription");
  const medicines = prescriptions[0]?.medicines.map((m) => `${m.name} (${m.frequency.toLowerCase()})`) ?? [];

  const observations = [
    history.allergies.length > 0
      ? `Mention the ${history.allergies.join(", ")} allergy before any new medicine is prescribed.`
      : "No allergies are recorded. Add any you know of.",
    reports.length === 0 ? "No reports are in the locker yet, so there is little to summarise." : "",
    "These notes are sample wording for the demo, not a medical opinion.",
  ].filter(Boolean);

  const items: Omit<SummaryItem, "id">[] = [
    {
      section: "Medical background",
      text: `${profile.name}, ${profile.age} years, ${profile.gender}, blood group ${profile.bloodGroup}. Existing conditions: ${listOr(history.conditions, "none recorded")}. Previous surgeries: ${listOr(history.surgeries, "none recorded")}. Family history: ${listOr(history.family, "none recorded")}.`,
      source: "Profile and medical history",
      verify: false,
    },
    {
      section: "Allergies",
      text: listOr(history.allergies, "No allergies recorded."),
      source: "Medical history",
      verify: history.allergies.length === 0,
    },
    {
      section: "Current medications",
      text: listOr([...history.medications, ...medicines], "No medications recorded."),
      source: prescriptions[0] ? `Medical history and prescription ${prescriptions[0].id}` : "Medical history",
      verify: false,
    },
    {
      section: "Laboratory results and scans",
      text:
        reports.length > 0
          ? `${reports.length} report${reports.length === 1 ? "" : "s"} in your locker: ${reports
              .map((d) => `${d.category} (${d.name}, ${formatDate(d.uploadedAt)})`)
              .join("; ")}. This demo lists the files only and does not read the values inside them.`
          : "No laboratory reports or scans uploaded yet.",
      source: "Medical locker",
      verify: true,
    },
    {
      section: "Previous consultations",
      text: listOr(
        prescriptions.slice(0, 3).map((p) => `${p.date}: ${p.doctor} (${p.specialization}) for ${p.diagnosis.toLowerCase()}`),
        "No consultations recorded yet.",
      ),
      source: "Prescriptions",
      verify: false,
    },
    { section: "Observations", text: observations.join(" "), source: "Demo rules", verify: true },
  ];

  return items.map((item, index) => ({ ...item, id: `item-${index + 1}` }));
}

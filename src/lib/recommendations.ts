import type { NearbyDoctor } from "@/data/mock";
import type { MedicalHistory } from "@/data/patient-mock";

// Simple keyword rules for the demo. This is not AI and not medical advice.
const rules: { specialization: string; keywords: string[] }[] = [
  { specialization: "Pulmonologist", keywords: ["asthma", "breath", "cough", "lung", "wheez"] },
  { specialization: "Cardiologist", keywords: ["heart", "blood pressure", "hypertension", "cholesterol", "chest pain"] },
  { specialization: "Dermatologist", keywords: ["skin", "eczema", "dermatitis", "rash", "acne"] },
  { specialization: "Orthopedic", keywords: ["joint", "knee", "fracture", "back pain", "arthritis", "bone"] },
  { specialization: "General Physician", keywords: ["diabetes", "thyroid", "fever", "allerg", "penicillin"] },
];

export type Recommendation = { specialization: string; reasons: string[]; doctors: NearbyDoctor[] };

/** Suggests verified doctors whose speciality matches words in the patient's history. */
export function recommendDoctors(history: MedicalHistory, doctors: NearbyDoctor[]): Recommendation[] {
  const entries = [...history.conditions, ...history.allergies, ...history.medications, ...history.surgeries, ...history.family];
  return rules.flatMap(({ specialization, keywords }) => {
    const reasons = entries.filter((entry) => keywords.some((word) => entry.toLowerCase().includes(word)));
    if (reasons.length === 0) return [];
    return [
      {
        specialization,
        reasons,
        doctors: doctors.filter((d) => d.verified && d.specialization === specialization),
      },
    ];
  });
}

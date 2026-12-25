import { doctorPatients, type Prescription } from "@/data/mock";
import type { LockerDocument, MedicalHistory, PatientProfile } from "@/data/patient-mock";
import type { DemoState } from "@/lib/demo-store";
import { initialsOf } from "@/lib/format";

export type ResolvedPatientRecord = {
  profile: PatientProfile;
  initials: string;
  history: MedicalHistory;
  documents: LockerDocument[];
  prescriptions: Prescription[];
  isLiveStorePatient: boolean;
};

type SamplePatientData = {
  bloodGroup: string;
  phone: string;
  address: string;
  emergencyContact: string;
  history: MedicalHistory;
  documents: LockerDocument[];
  prescriptions: Prescription[];
};

const samplePatientsByUid: Record<string, SamplePatientData> = {
  "PT-4M9Q7C": {
    bloodGroup: "O+",
    phone: "+91 98230 44510",
    address: "Kothrud, Pune",
    emergencyContact: "Rohan Nair · +91 98230 44511",
    history: {
      allergies: ["Sulfa drugs"],
      conditions: ["Chronic migraine", "Mild iron-deficiency anemia"],
      medications: ["Sumatriptan 50 mg as needed", "Ferrous ascorbate 100 mg daily"],
      surgeries: [],
      family: ["Mother: migraine"],
    },
    documents: [
      {
        id: "DOC-PN-1",
        name: "Brain_MRI_Nov2026.pdf",
        category: "MRI",
        uploadedAt: "2026-11-18T10:20:00.000Z",
        sizeBytes: 2_150_000,
        mimeType: "application/pdf",
        sample: true,
      },
      {
        id: "DOC-PN-2",
        name: "Hemoglobin_panel_Dec2026.pdf",
        category: "Blood Report",
        uploadedAt: "2026-12-05T08:45:00.000Z",
        sizeBytes: 194_000,
        mimeType: "application/pdf",
        sample: true,
      },
    ],
    prescriptions: [
      {
        id: "RX-1031",
        patientUid: "PT-4M9Q7C",
        date: "10 Dec 2026",
        doctor: "Dr. Meera Iyer",
        specialization: "General Physician",
        clinic: "CityCare Clinic",
        diagnosis: "Migraine follow-up",
        medicines: [
          { name: "Sumatriptan 50 mg", dosage: "1 tablet", frequency: "At onset of headache", duration: "As needed" },
          { name: "Naproxen 250 mg", dosage: "1 tablet", frequency: "After food if needed", duration: "5 days" },
        ],
        notes: "Maintain a headache diary and stay hydrated.",
      },
    ],
  },
  "PT-2X6B8D": {
    bloodGroup: "A+",
    phone: "+91 97654 22109",
    address: "Aundh, Pune",
    emergencyContact: "Fatima Shaikh · +91 97654 22110",
    history: {
      allergies: [],
      conditions: ["Essential hypertension", "Dyslipidemia"],
      medications: ["Amlodipine 5 mg once daily", "Atorvastatin 10 mg at night"],
      surgeries: ["Laparoscopic cholecystectomy, 2021"],
      family: ["Father: coronary artery disease", "Mother: hypertension"],
    },
    documents: [
      {
        id: "DOC-IS-1",
        name: "Lipid_profile_Dec2026.pdf",
        category: "Blood Report",
        uploadedAt: "2026-12-01T07:30:00.000Z",
        sizeBytes: 240_000,
        mimeType: "application/pdf",
        sample: true,
      },
    ],
    prescriptions: [
      {
        id: "RX-1024",
        patientUid: "PT-2X6B8D",
        date: "08 Dec 2026",
        doctor: "Dr. Meera Iyer",
        specialization: "General Physician",
        clinic: "CityCare Clinic",
        diagnosis: "Blood pressure review",
        medicines: [
          { name: "Amlodipine 5 mg", dosage: "1 tablet", frequency: "Once daily in the morning", duration: "30 days" },
        ],
        notes: "Monitor home BP twice weekly and limit sodium intake.",
      },
    ],
  },
  "PT-7T3H5K": {
    bloodGroup: "AB+",
    phone: "+91 99221 77834",
    address: "Wakad, Pune",
    emergencyContact: "Amit Patil · +91 99221 77835",
    history: {
      allergies: ["Latex"],
      conditions: ["Hypothyroidism"],
      medications: ["Levothyroxine 50 mcg before breakfast"],
      surgeries: [],
      family: ["Sister: hypothyroidism"],
    },
    documents: [
      {
        id: "DOC-SP-1",
        name: "Thyroid_TSH_Nov2026.pdf",
        category: "Blood Report",
        uploadedAt: "2026-11-28T09:10:00.000Z",
        sizeBytes: 185_000,
        mimeType: "application/pdf",
        sample: true,
      },
    ],
    prescriptions: [
      {
        id: "RX-1015",
        patientUid: "PT-7T3H5K",
        date: "02 Dec 2026",
        doctor: "Dr. Meera Iyer",
        specialization: "General Physician",
        clinic: "CityCare Clinic",
        diagnosis: "Hypothyroidism routine review",
        medicines: [
          { name: "Levothyroxine 50 mcg", dosage: "1 tablet", frequency: "Empty stomach every morning", duration: "60 days" },
        ],
        notes: "Repeat TSH panel after 8 weeks.",
      },
    ],
  },
};

/** Returns all known demo UIDs (the active patient store UID plus doctorPatients). */
export function knownPatientUids(store: Pick<DemoState, "profile">): string[] {
  const set = new Set<string>([store.profile.uid.toUpperCase()]);
  for (const p of doctorPatients) set.add(p.uid.toUpperCase());
  return [...set];
}

/** Resolves a patient UID to either the live patient store or a matching demo patient record. */
export function resolveDemoPatient(uid: string, store: DemoState): ResolvedPatientRecord | null {
  const normalized = uid.trim().toUpperCase();
  if (normalized === store.profile.uid.toUpperCase()) {
    const storePrescriptions = store.prescriptions.filter(
      (rx) => !rx.patientUid || rx.patientUid.toUpperCase() === normalized,
    );
    return {
      profile: store.profile,
      initials: initialsOf(store.profile.name),
      history: store.history,
      documents: store.documents,
      prescriptions: storePrescriptions,
      isLiveStorePatient: true,
    };
  }

  const summary = doctorPatients.find((p) => p.uid.toUpperCase() === normalized);
  const sample = samplePatientsByUid[normalized];
  if (!summary || !sample) return null;

  const addedPrescriptions = store.prescriptions.filter(
    (rx) => rx.patientUid?.toUpperCase() === normalized,
  );

  return {
    profile: {
      uid: summary.uid,
      name: summary.name,
      email: `${summary.name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      phone: sample.phone,
      age: String(summary.age),
      gender: summary.gender,
      bloodGroup: sample.bloodGroup,
      address: sample.address,
      emergencyContact: sample.emergencyContact,
    },
    initials: initialsOf(summary.name),
    history: sample.history,
    documents: sample.documents,
    prescriptions: [...addedPrescriptions, ...sample.prescriptions],
    isLiveStorePatient: false,
  };
}

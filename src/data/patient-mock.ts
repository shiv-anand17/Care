// Sample data for the patient portal. Nothing here is real or sent anywhere.

export const documentCategories = [
  "Prescription",
  "Blood Report",
  "X-Ray",
  "MRI",
  "CT Scan",
  "Ultrasound",
  "Discharge Summary",
] as const;

export type DocumentCategory = (typeof documentCategories)[number];

export type LockerDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  /** ISO date and time of the upload. */
  uploadedAt: string;
  sizeBytes: number;
  mimeType: string;
  /** Sample documents have no real file behind them. */
  sample: boolean;
};

export const historySections = [
  { key: "allergies", label: "Allergies", placeholder: "e.g. Penicillin" },
  { key: "conditions", label: "Existing medical conditions", placeholder: "e.g. Seasonal asthma" },
  { key: "medications", label: "Current medications", placeholder: "e.g. Montelukast 10 mg at night" },
  { key: "surgeries", label: "Previous surgeries", placeholder: "e.g. Appendix removal, 2015" },
  { key: "family", label: "Family medical history", placeholder: "e.g. Father: type 2 diabetes" },
] as const;

export type HistoryKey = (typeof historySections)[number]["key"];
export type MedicalHistory = Record<HistoryKey, string[]>;

export type PatientProfile = {
  uid: string;
  name: string;
  email: string;
  phone: string;
  age: string;
  gender: string;
  bloodGroup: string;
  address: string;
  emergencyContact: string;
};

export type SummaryItem = { id: string; section: string; text: string; source: string; verify: boolean };
export type SummaryDraft = { createdAt: string; items: SummaryItem[] };
export type SummaryVersion = { id: string; version: number; confirmedAt: string; items: SummaryItem[] };

export type Share = {
  id: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  /** Names of the documents shared, kept even if a document is deleted later. */
  documentNames: string[];
  includesSummary: boolean;
  purpose: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type Activity = { id: string; at: string; text: string };

export type PrivacySettings = { allowSummary: boolean; appointmentEmails: boolean; shareAlerts: boolean };

export const initialProfile: PatientProfile = {
  uid: "PT-8F3K2A",
  name: "Aarav Sharma",
  email: "aarav.sharma@example.com",
  phone: "+91 98765 43210",
  age: "32",
  gender: "Male",
  bloodGroup: "B+",
  address: "Baner, Pune",
  emergencyContact: "Neha Sharma · +91 98200 11223",
};

export const initialHistory: MedicalHistory = {
  allergies: ["Penicillin"],
  conditions: ["Seasonal asthma"],
  medications: ["Montelukast 10 mg at night", "Salbutamol inhaler when needed"],
  surgeries: ["Appendix removal, 2015"],
  family: ["Father: type 2 diabetes", "Mother: high blood pressure"],
};

export const initialDocuments: LockerDocument[] = [
  { id: "DOC-1", name: "CBC_blood_report_Dec.pdf", category: "Blood Report", uploadedAt: "2026-12-10T09:15:00.000Z", sizeBytes: 284_000, mimeType: "application/pdf", sample: true },
  { id: "DOC-2", name: "Chest_xray_Sep.jpg", category: "X-Ray", uploadedAt: "2026-09-04T11:40:00.000Z", sizeBytes: 1_420_000, mimeType: "image/jpeg", sample: true },
  { id: "DOC-3", name: "Dr_Iyer_prescription_12Dec.pdf", category: "Prescription", uploadedAt: "2026-12-12T12:05:00.000Z", sizeBytes: 96_000, mimeType: "application/pdf", sample: true },
  { id: "DOC-4", name: "Abdomen_ultrasound_2025.pdf", category: "Ultrasound", uploadedAt: "2025-11-21T08:30:00.000Z", sizeBytes: 512_000, mimeType: "application/pdf", sample: true },
];

export const initialSettings: PrivacySettings = { allowSummary: true, appointmentEmails: true, shareAlerts: true };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Sample shares placed around the current time, so one is always active. Call in the browser only. */
export function sampleShares(now: number): Share[] {
  const iso = (offset: number) => new Date(now + offset).toISOString();
  return [
    {
      id: "SH-1",
      doctorId: "DR-5",
      doctorName: "Dr. Ananya Desai",
      clinic: "Breathe Well Hospital",
      documentNames: ["Chest_xray_Sep.jpg", "CBC_blood_report_Dec.pdf"],
      includesSummary: false,
      purpose: "Asthma follow-up",
      createdAt: iso(-1 * DAY),
      expiresAt: iso(6 * DAY),
      revokedAt: null,
    },
    {
      id: "SH-2",
      doctorId: "DR-1",
      doctorName: "Dr. Meera Iyer",
      clinic: "CityCare Clinic",
      documentNames: ["CBC_blood_report_Dec.pdf"],
      includesSummary: false,
      purpose: "Fever review",
      createdAt: iso(-12 * DAY),
      expiresAt: iso(-11 * DAY),
      revokedAt: null,
    },
    {
      id: "SH-3",
      doctorId: "DR-3",
      doctorName: "Dr. Rohan Kulkarni",
      clinic: "SkinFirst Clinic",
      documentNames: ["Dr_Iyer_prescription_12Dec.pdf"],
      includesSummary: false,
      purpose: "Skin allergy check",
      createdAt: iso(-40 * DAY),
      expiresAt: iso(-10 * DAY),
      revokedAt: iso(-38 * DAY),
    },
  ];
}

export function sampleActivity(now: number): Activity[] {
  const iso = (offset: number) => new Date(now + offset).toISOString();
  return [
    { id: "ACT-1", at: iso(-1 * DAY), text: "Shared 2 documents with Dr. Ananya Desai" },
    { id: "ACT-2", at: iso(-11 * DAY), text: "Uploaded Dr_Iyer_prescription_12Dec.pdf to the locker" },
    { id: "ACT-3", at: iso(-38 * DAY), text: "Revoked Dr. Rohan Kulkarni's access" },
  ];
}

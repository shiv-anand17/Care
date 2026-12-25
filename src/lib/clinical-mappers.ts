import type { Medicine, Prescription } from "@/data/mock";
import type { DocumentCategory, HistoryKey, LockerDocument, MedicalHistory } from "@/data/patient-mock";

export type HistoryItemRow = {
  id: string;
  category: HistoryKey;
  item_text: string;
  created_at: string;
};

export type HistoryListMap = Record<HistoryKey, Array<{ id: string; text: string }>>;

export function emptyHistory(): MedicalHistory {
  return { allergies: [], conditions: [], medications: [], surgeries: [], family: [] };
}

export function emptyHistoryListMap(): HistoryListMap {
  return { allergies: [], conditions: [], medications: [], surgeries: [], family: [] };
}

export function groupHistoryRows(rows: HistoryItemRow[]): {
  history: MedicalHistory;
  itemsByCategory: HistoryListMap;
} {
  const history = emptyHistory();
  const itemsByCategory = emptyHistoryListMap();

  for (const row of rows) {
    if (row.category in history) {
      history[row.category].push(row.item_text);
      itemsByCategory[row.category].push({ id: row.id, text: row.item_text });
    }
  }

  return { history, itemsByCategory };
}

export function sanitizeStorageFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 120) || "document";
}

export function formatClinicalDate(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export type ConsultationView = {
  id: string;
  visitDate: string;
  reason: string | null;
  diagnosis: string;
  clinicalNotes: string | null;
  doctorName: string;
  specialization: string;
  clinicName: string;
  createdAt: string;
};

export function mapDocumentRow(row: {
  id: string;
  name: string;
  category: string;
  uploaded_at: string;
  size_bytes: number;
  mime_type: string;
}): LockerDocument {
  return {
    id: row.id,
    name: row.name,
    category: row.category as DocumentCategory,
    uploadedAt: row.uploaded_at,
    sizeBytes: Number(row.size_bytes),
    mimeType: row.mime_type,
    sample: false,
  };
}

export function mapPrescriptionRow(row: {
  rx_code: string;
  patient_uid?: string;
  prescribed_at: string;
  diagnosis: string;
  notes: string | null;
  doctorName: string;
  specialization: string;
  clinicName: string;
  medicines: Medicine[];
}): Prescription {
  const base: Prescription = {
    id: row.rx_code,
    date: formatClinicalDate(row.prescribed_at),
    doctor: row.doctorName,
    specialization: row.specialization,
    clinic: row.clinicName,
    diagnosis: row.diagnosis,
    medicines: row.medicines,
    notes: row.notes ?? "",
  };
  if (row.patient_uid) base.patientUid = row.patient_uid;
  return base;
}

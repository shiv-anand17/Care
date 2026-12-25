import type { MedicalHistory } from "@/data/patient-mock";
import { formatClinicalDate } from "@/lib/clinical-mappers";

export type DirectoryDoctor = {
  id: string;
  name: string;
  specialization: string;
  clinic: string;
  city: string;
  area: string;
  registrationNumber: string;
  qualifications: string;
  experienceYears: number;
  fee: number;
  verified: boolean;
  times: string[];
};

export type AppointmentItem = {
  id: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  clinic: string;
  patientId: string;
  patientName?: string;
  patientUid?: string;
  dateIso: string;
  dateLabel: string;
  time: string;
  reason: string | null;
  status: "upcoming" | "completed" | "cancelled";
};

export type ReminderItem = {
  id: string;
  medicine: string;
  dose: string;
  time: string;
  note: string;
  taken: boolean;
};

export type AdminDoctorItem = {
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  specialization: string;
  registrationNumber: string;
  clinicName: string;
  city: string;
  verified: boolean;
};

export type PrivacySettingsState = {
  allowSummary: boolean;
  appointmentEmails: boolean;
  shareAlerts: boolean;
};

const defaultTimes = ["10:00 AM", "11:30 AM", "04:00 PM", "06:30 PM"];

export function mapVerifiedDoctorRow(row: {
  user_id: string;
  fullName: string;
  specialization: string;
  clinic_name: string;
  city: string;
  area?: string | null;
  registration_number: string;
  qualifications?: string | null;
  experience_years?: number | null;
  fee?: number | null;
  verified: boolean;
  available_times?: string[] | null;
}): DirectoryDoctor {
  return {
    id: row.user_id,
    name: row.fullName,
    specialization: row.specialization,
    clinic: row.clinic_name,
    city: row.city,
    area: row.area?.trim() || row.city,
    registrationNumber: row.registration_number,
    qualifications: row.qualifications?.trim() || row.specialization,
    experienceYears: Number(row.experience_years ?? 0),
    fee: Number(row.fee ?? 500),
    verified: Boolean(row.verified),
    times:
      Array.isArray(row.available_times) && row.available_times.length > 0
        ? row.available_times
        : defaultTimes,
  };
}

export function mapAppointmentRow(row: {
  id: string;
  doctor_id: string;
  doctorName: string;
  specialization: string;
  clinic: string;
  patient_id: string;
  patientName?: string;
  patientUid?: string;
  appointment_date: string;
  appointment_time: string;
  reason: string | null;
  status: string;
}): AppointmentItem {
  const status =
    row.status === "completed" || row.status === "cancelled" ? row.status : "upcoming";
  const base: AppointmentItem = {
    id: row.id,
    doctorId: row.doctor_id,
    doctorName: row.doctorName,
    specialization: row.specialization,
    clinic: row.clinic,
    patientId: row.patient_id,
    dateIso: row.appointment_date,
    dateLabel: formatClinicalDate(row.appointment_date),
    time: row.appointment_time,
    reason: row.reason,
    status,
  };
  if (row.patientName) base.patientName = row.patientName;
  if (row.patientUid) base.patientUid = row.patientUid;
  return base;
}

export function mapReminderRow(row: {
  id: string;
  medicine: string;
  dose: string;
  time_label: string;
  note: string | null;
  taken: boolean;
}): ReminderItem {
  return {
    id: row.id,
    medicine: row.medicine,
    dose: row.dose,
    time: row.time_label,
    note: row.note ?? "",
    taken: Boolean(row.taken),
  };
}

const recommendationRules: { specialization: string; keywords: string[] }[] = [
  { specialization: "Pulmonologist", keywords: ["asthma", "breath", "cough", "lung", "wheez"] },
  { specialization: "Cardiologist", keywords: ["heart", "blood pressure", "hypertension", "cholesterol", "chest pain"] },
  { specialization: "Dermatologist", keywords: ["skin", "eczema", "dermatitis", "rash", "acne"] },
  { specialization: "Orthopedic", keywords: ["joint", "knee", "fracture", "back pain", "arthritis", "bone"] },
  { specialization: "General Physician", keywords: ["diabetes", "thyroid", "fever", "allerg", "penicillin"] },
];

export type DirectoryRecommendation = {
  specialization: string;
  reasons: string[];
  doctors: DirectoryDoctor[];
};

export function recommendVerifiedDoctors(
  history: MedicalHistory,
  doctors: DirectoryDoctor[],
): DirectoryRecommendation[] {
  const entries = [
    ...history.conditions,
    ...history.allergies,
    ...history.medications,
    ...history.surgeries,
    ...history.family,
  ];
  return recommendationRules.flatMap(({ specialization, keywords }) => {
    const reasons = entries.filter((entry) =>
      keywords.some((word) => entry.toLowerCase().includes(word)),
    );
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

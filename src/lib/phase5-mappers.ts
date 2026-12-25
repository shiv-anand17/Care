import type { AppRole } from "@/lib/auth.server";

export const STANDARD_TIME_SLOTS = [
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "01:00 PM",
  "04:00 PM",
  "04:30 PM",
  "05:00 PM",
  "05:30 PM",
  "06:30 PM",
  "07:00 PM",
] as const;

export type DoctorProfileUpdateInput = {
  fullName: string;
  phone: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  clinicName: string;
  city: string;
  area: string;
  fee: number;
  availableTimes: string[];
};

const TIME_SLOT_PATTERN = /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i;

/** Normalizes, deduplicates, and validates doctor appointment time slots. */
export function normalizeTimeSlots(slots: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of slots) {
    const cleaned = raw.trim().replace(/\s+/g, " ").toUpperCase();
    if (!cleaned || !TIME_SLOT_PATTERN.test(cleaned)) continue;
    // Ensure consistent two-digit hour formatting like "09:00 AM" or "10:30 AM"
    const [hm = "", meridiem = ""] = cleaned.split(" ");
    const [h = "", m = ""] = hm.split(":");
    const formatted = `${h.padStart(2, "0")}:${m} ${meridiem}`;
    if (!seen.has(formatted)) {
      seen.add(formatted);
      result.push(formatted);
    }
    if (result.length >= 24) break;
  }

  return result;
}

export function validateDoctorProfileInput(input: DoctorProfileUpdateInput): {
  ok: true;
  cleaned: DoctorProfileUpdateInput;
} | {
  ok: false;
  error: string;
} {
  const fullName = input.fullName.trim();
  const specialization = input.specialization.trim();
  const clinicName = input.clinicName.trim();
  const city = input.city.trim();

  if (fullName.length < 2 || fullName.length > 100) {
    return { ok: false, error: "Full name must be between 2 and 100 characters." };
  }
  if (!specialization) {
    return { ok: false, error: "Specialization is required." };
  }
  if (clinicName.length < 2 || clinicName.length > 120) {
    return { ok: false, error: "Clinic or hospital name must be between 2 and 120 characters." };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }
  if (!Number.isInteger(input.experienceYears) || input.experienceYears < 0 || input.experienceYears > 80) {
    return { ok: false, error: "Years of experience must be between 0 and 80." };
  }
  if (!Number.isInteger(input.fee) || input.fee < 0 || input.fee > 100000) {
    return { ok: false, error: "Consultation fee must be a valid whole number." };
  }

  const normalizedTimes = normalizeTimeSlots(input.availableTimes);
  if (normalizedTimes.length === 0) {
    return { ok: false, error: "Select or add at least one valid appointment time slot (e.g. 10:00 AM)." };
  }

  return {
    ok: true,
    cleaned: {
      fullName,
      phone: input.phone.trim().slice(0, 20),
      specialization: specialization.slice(0, 100),
      qualifications: input.qualifications.trim().slice(0, 160),
      experienceYears: input.experienceYears,
      clinicName,
      city,
      area: input.area.trim().slice(0, 80),
      fee: input.fee,
      availableTimes: normalizedTimes,
    },
  };
}

export type AdminUserItem = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: AppRole;
  isActive: boolean;
  createdAt: string;
  patientUid?: string;
  specialization?: string;
  registrationNumber?: string;
  verified?: boolean;
};

export type AdminOverviewStats = {
  totalPatients: number;
  totalDoctors: number;
  pendingDoctors: number;
  verifiedDoctors: number;
  activeAccounts: number;
  suspendedAccounts: number;
  totalAppointments: number;
  upcomingAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
};

export function canAdminChangeAccountStatus(adminUserId: string, targetUserId: string): boolean {
  return Boolean(adminUserId && targetUserId && adminUserId !== targetUserId);
}

export function canAdminCancelAppointment(status: string): boolean {
  return status === "upcoming";
}

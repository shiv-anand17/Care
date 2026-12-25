import { createServerFn } from "@tanstack/react-start";
import { isSupabaseConfigured } from "./supabase/env";
import { createSupabaseServerClient } from "./supabase/server.server";

export type AppRole = "patient" | "doctor" | "admin";

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: AppRole;
  patientProfile: {
    patientUid: string;
    age: number | null;
    gender: string | null;
    bloodGroup: string | null;
    address: string | null;
    emergencyContact: string | null;
  } | null;
  doctorProfile: {
    specialization: string;
    registrationNumber: string;
    clinicName: string;
    city: string;
    area: string | null;
    qualifications: string | null;
    experienceYears: number;
    fee: number;
    availableTimes: string[];
    verified: boolean;
  } | null;
};

/**
 * Verifies the current Supabase session JWT on the server (`getUser()`) and loads
 * the authoritative role from `user_roles` plus the matching profile row.
 */
export const getSessionUserFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<SessionUser | null> => {
    if (!isSupabaseConfigured()) return null;

    const supabase = createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return null;

    const [{ data: roleRow }, { data: profileRow }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles").select("full_name, email, phone, is_active").eq("id", user.id).maybeSingle(),
    ]);

    if (profileRow?.is_active === false) {
      return null;
    }

    const role = roleRow?.role as AppRole | undefined;
    if (role !== "patient" && role !== "doctor" && role !== "admin") return null;

    let patientProfile: SessionUser["patientProfile"] = null;
    let doctorProfile: SessionUser["doctorProfile"] = null;

    if (role === "patient") {
      const { data: pp } = await supabase
        .from("patient_profiles")
        .select("patient_uid, age, gender, blood_group, address, emergency_contact")
        .eq("user_id", user.id)
        .maybeSingle();

      if (pp) {
        patientProfile = {
          patientUid: pp.patient_uid as string,
          age: (pp.age as number | null) ?? null,
          gender: (pp.gender as string | null) ?? null,
          bloodGroup: (pp.blood_group as string | null) ?? null,
          address: (pp.address as string | null) ?? null,
          emergencyContact: (pp.emergency_contact as string | null) ?? null,
        };
      }
    } else if (role === "doctor") {
      const { data: dp } = await supabase
        .from("doctor_profiles")
        .select(
          "specialization, registration_number, clinic_name, city, area, qualifications, experience_years, fee, available_times, verified",
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (dp) {
        doctorProfile = {
          specialization: dp.specialization as string,
          registrationNumber: dp.registration_number as string,
          clinicName: dp.clinic_name as string,
          city: dp.city as string,
          area: (dp.area as string | null) ?? null,
          qualifications: (dp.qualifications as string | null) ?? null,
          experienceYears: Number(dp.experience_years ?? 0),
          fee: Number(dp.fee ?? 500),
          availableTimes: Array.isArray(dp.available_times)
            ? (dp.available_times as string[])
            : ["10:00 AM", "11:30 AM", "04:00 PM", "06:30 PM"],
          verified: Boolean(dp.verified),
        };
      }
    }

    return {
      id: user.id,
      email: (profileRow?.email as string | undefined) ?? user.email ?? "",
      fullName: (profileRow?.full_name as string | undefined) ?? user.email ?? "User",
      phone: (profileRow?.phone as string | null | undefined) ?? null,
      role,
      patientProfile,
      doctorProfile,
    };
  },
);

export const signOutServerFn = createServerFn({ method: "POST" }).handler(async () => {
  if (!isSupabaseConfigured()) return;
  const supabase = createSupabaseServerClient();
  await supabase.auth.signOut();
});

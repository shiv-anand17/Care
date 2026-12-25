import { createServerFn } from "@tanstack/react-start";
import { getSessionUserFn } from "./auth.server";
import {
  mapAppointmentRow,
  mapReminderRow,
  mapVerifiedDoctorRow,
  type AdminDoctorItem,
  type AppointmentItem,
  type DirectoryDoctor,
  type PrivacySettingsState,
  type ReminderItem,
} from "./phase4-mappers";
import { getSupabaseAdminClient } from "./supabase/admin.server";
import { createSupabaseServerClient } from "./supabase/server.server";

// ============================================================================
// 1. Verified Doctor Directory
// ============================================================================

export const getVerifiedDoctorsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<DirectoryDoctor[]> => {
    const user = await getSessionUserFn();
    if (!user) return [];

    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("doctor_profiles")
      .select(
        "user_id, specialization, clinic_name, city, area, registration_number, qualifications, experience_years, fee, verified, available_times, profiles!inner(full_name)",
      )
      .eq("verified", true)
      .order("clinic_name", { ascending: true });

    return (data ?? []).map((row) => {
      const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return mapVerifiedDoctorRow({
        user_id: row.user_id as string,
        fullName: (p?.full_name as string | undefined) ?? "Doctor",
        specialization: row.specialization as string,
        clinic_name: row.clinic_name as string,
        city: row.city as string,
        area: (row.area as string | null | undefined) ?? null,
        registration_number: row.registration_number as string,
        qualifications: (row.qualifications as string | null | undefined) ?? null,
        experience_years: (row.experience_years as number | null | undefined) ?? 0,
        fee: (row.fee as number | null | undefined) ?? 500,
        verified: Boolean(row.verified),
        available_times: (row.available_times as string[] | null | undefined) ?? null,
      });
    });
  },
);

// ============================================================================
// 2. Appointments (Patient & Doctor)
// ============================================================================

export const getDoctorBookedSlotsFn = createServerFn({ method: "GET" })
  .inputValidator((input: { doctorId: string }) => input)
  .handler(async ({ data }): Promise<Array<{ dateIso: string; time: string }>> => {
    const user = await getSessionUserFn();
    if (!user) return [];

    // Project only non-PII slot date/time for upcoming bookings so double-booking is prevented.
    const admin = getSupabaseAdminClient();
    const { data: rows } = await admin
      .from("appointments")
      .select("appointment_date, appointment_time")
      .eq("doctor_id", data.doctorId)
      .eq("status", "upcoming");

    return (rows ?? []).map((r) => ({
      dateIso: r.appointment_date as string,
      time: r.appointment_time as string,
    }));
  });

export const getPatientAppointmentsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AppointmentItem[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return [];

    const supabase = createSupabaseServerClient();
    const { data: rows } = await supabase
      .from("appointments")
      .select("id, doctor_id, patient_id, appointment_date, appointment_time, reason, status")
      .eq("patient_id", user.id)
      .order("appointment_date", { ascending: true })
      .order("created_at", { ascending: false });

    const doctorIds = [...new Set((rows ?? []).map((r) => r.doctor_id as string))];
    const doctorMap = new Map<string, { name: string; spec: string; clinic: string }>();

    if (doctorIds.length > 0) {
      const { data: docs } = await supabase
        .from("doctor_profiles")
        .select("user_id, specialization, clinic_name, area, city, profiles!inner(full_name)")
        .in("user_id", doctorIds);

      for (const d of docs ?? []) {
        const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
        const loc = (d.area as string | null) || (d.city as string);
        doctorMap.set(d.user_id as string, {
          name: (p?.full_name as string | undefined) ?? "Doctor",
          spec: d.specialization as string,
          clinic: loc ? `${d.clinic_name as string}, ${loc}` : (d.clinic_name as string),
        });
      }
    }

    return (rows ?? []).map((r) => {
      const doc = doctorMap.get(r.doctor_id as string);
      return mapAppointmentRow({
        id: r.id as string,
        doctor_id: r.doctor_id as string,
        doctorName: doc?.name ?? "Doctor",
        specialization: doc?.spec ?? "",
        clinic: doc?.clinic ?? "",
        patient_id: r.patient_id as string,
        appointment_date: r.appointment_date as string,
        appointment_time: r.appointment_time as string,
        reason: (r.reason as string | null) ?? null,
        status: r.status as string,
      });
    });
  },
);

export const bookAppointmentFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { doctorId: string; dateIso: string; time: string; reason?: string }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: true; id: string } | { ok: false; error: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return { ok: false, error: "Only patients can book appointments." };
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dateIso)) {
      return { ok: false, error: "Invalid appointment date." };
    }
    const time = data.time.trim();
    if (!time) return { ok: false, error: "Select an appointment time." };

    const supabase = createSupabaseServerClient();
    const { data: inserted, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: user.id,
        doctor_id: data.doctorId,
        appointment_date: data.dateIso,
        appointment_time: time,
        reason: data.reason?.trim().slice(0, 200) || null,
        status: "upcoming",
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: "That time slot was just booked. Please choose another." };
      }
      return { ok: false, error: error.message };
    }

    return { ok: true, id: inserted.id as string };
  });

export const cancelPatientAppointmentFn = createServerFn({ method: "POST" })
  .inputValidator((input: { appointmentId: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", data.appointmentId)
      .eq("patient_id", user.id)
      .eq("status", "upcoming");

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

export const getDoctorAppointmentsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ verified: boolean; appointments: AppointmentItem[] }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") return { verified: false, appointments: [] };
    if (!user.doctorProfile?.verified) return { verified: false, appointments: [] };

    const supabase = createSupabaseServerClient();
    const { data: rows } = await supabase
      .from("appointments")
      .select("id, doctor_id, patient_id, appointment_date, appointment_time, reason, status")
      .eq("doctor_id", user.id)
      .order("appointment_date", { ascending: true })
      .order("created_at", { ascending: false });

    const patientIds = [...new Set((rows ?? []).map((r) => r.patient_id as string))];
    const patientMap = new Map<string, { name: string; uid: string }>();

    if (patientIds.length > 0) {
      const admin = getSupabaseAdminClient();
      const { data: ppRows } = await admin
        .from("patient_profiles")
        .select("user_id, patient_uid, profiles!inner(full_name)")
        .in("user_id", patientIds);

      for (const pp of ppRows ?? []) {
        const p = Array.isArray(pp.profiles) ? pp.profiles[0] : pp.profiles;
        patientMap.set(pp.user_id as string, {
          name: (p?.full_name as string | undefined) ?? "Patient",
          uid: pp.patient_uid as string,
        });
      }
    }

    const appointments = (rows ?? []).map((r) => {
      const pat = patientMap.get(r.patient_id as string);
      return mapAppointmentRow({
        id: r.id as string,
        doctor_id: r.doctor_id as string,
        doctorName: user.fullName,
        specialization: user.doctorProfile?.specialization ?? "",
        clinic: user.doctorProfile?.clinicName ?? "",
        patient_id: r.patient_id as string,
        ...(pat?.name ? { patientName: pat.name } : {}),
        ...(pat?.uid ? { patientUid: pat.uid } : {}),
        appointment_date: r.appointment_date as string,
        appointment_time: r.appointment_time as string,
        reason: (r.reason as string | null) ?? null,
        status: r.status as string,
      });
    });

    return { verified: true, appointments };
  },
);

export const updateDoctorAppointmentStatusFn = createServerFn({ method: "POST" })
  .inputValidator((input: { appointmentId: string; status: "completed" | "cancelled" }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor" || !user.doctorProfile?.verified) {
      return { ok: false, error: "Only verified doctors can update appointments." };
    }

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("appointments")
      .update({ status: data.status })
      .eq("id", data.appointmentId)
      .eq("doctor_id", user.id)
      .eq("status", "upcoming");

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

// ============================================================================
// 3. Admin Doctor Verification
// ============================================================================

export const getAdminDoctorsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminDoctorItem[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") return [];

    // Admin RLS on doctor_profiles and profiles permits admin SELECT.
    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("doctor_profiles")
      .select(
        "user_id, specialization, registration_number, clinic_name, city, verified, profiles!inner(full_name, email, phone)",
      )
      .order("verified", { ascending: true });

    return (data ?? []).map((row) => {
      const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        userId: row.user_id as string,
        fullName: (p?.full_name as string | undefined) ?? "Doctor",
        email: (p?.email as string | undefined) ?? "",
        phone: (p?.phone as string | null | undefined) ?? null,
        specialization: row.specialization as string,
        registrationNumber: row.registration_number as string,
        clinicName: row.clinic_name as string,
        city: row.city as string,
        verified: Boolean(row.verified),
      };
    });
  },
);

export const setDoctorVerificationFn = createServerFn({ method: "POST" })
  .inputValidator((input: { doctorUserId: string; verified: boolean }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") {
      return { ok: false, error: "Forbidden: admin role required." };
    }

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("doctor_profiles")
      .update({ verified: data.verified })
      .eq("user_id", data.doctorUserId);

    if (error) return { ok: false, error: error.message };

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: null,
      doctor_id: data.doctorUserId,
      actor_id: user.id,
      event_type: data.verified ? "doctor_verified" : "doctor_unverified",
      metadata: { doctor_user_id: data.doctorUserId },
    });

    return { ok: true };
  });

// ============================================================================
// 4. Medicine Reminders
// ============================================================================

export const getPatientRemindersFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ReminderItem[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return [];

    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("medicine_reminders")
      .select("id, medicine, dose, time_label, note, taken")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: true });

    return (data ?? []).map((r) =>
      mapReminderRow(
        r as {
          id: string;
          medicine: string;
          dose: string;
          time_label: string;
          note: string | null;
          taken: boolean;
        },
      ),
    );
  },
);

export const createPatientReminderFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { medicine: string; dose: string; timeLabel: string; note?: string }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const medicine = data.medicine.trim();
    const dose = data.dose.trim() || "1 dose";
    const timeLabel = data.timeLabel.trim();
    if (!medicine || !timeLabel) {
      return { ok: false, error: "Medicine name and time are required." };
    }

    const supabase = createSupabaseServerClient();
    const { error } = await supabase.from("medicine_reminders").insert({
      patient_id: user.id,
      medicine: medicine.slice(0, 120),
      dose: dose.slice(0, 80),
      time_label: timeLabel.slice(0, 40),
      note: data.note?.trim().slice(0, 160) || null,
      taken: false,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

export const updatePatientReminderFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: string; medicine: string; dose: string; timeLabel: string; note?: string }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const medicine = data.medicine.trim();
    const timeLabel = data.timeLabel.trim();
    if (!medicine || !timeLabel) {
      return { ok: false, error: "Medicine name and time are required." };
    }

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("medicine_reminders")
      .update({
        medicine: medicine.slice(0, 120),
        dose: (data.dose.trim() || "1 dose").slice(0, 80),
        time_label: timeLabel.slice(0, 40),
        note: data.note?.trim().slice(0, 160) || null,
      })
      .eq("id", data.id)
      .eq("patient_id", user.id);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

export const togglePatientReminderFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; taken: boolean }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("medicine_reminders")
      .update({ taken: data.taken })
      .eq("id", data.id)
      .eq("patient_id", user.id);

    return { ok: !error };
  });

export const deletePatientReminderFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("medicine_reminders")
      .delete()
      .eq("id", data.id)
      .eq("patient_id", user.id);

    return { ok: !error };
  });

// ============================================================================
// 5. Patient Privacy Settings
// ============================================================================

export const getPatientPrivacySettingsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<PrivacySettingsState> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return { allowSummary: true, appointmentEmails: true, shareAlerts: true };
    }

    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("patient_profiles")
      .select("allow_summary, appointment_emails, share_alerts")
      .eq("user_id", user.id)
      .maybeSingle();

    return {
      allowSummary: (data?.allow_summary as boolean | undefined) ?? true,
      appointmentEmails: (data?.appointment_emails as boolean | undefined) ?? true,
      shareAlerts: (data?.share_alerts as boolean | undefined) ?? true,
    };
  },
);

export const updatePatientPrivacySettingsFn = createServerFn({ method: "POST" })
  .inputValidator((input: PrivacySettingsState) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("patient_profiles")
      .update({
        allow_summary: data.allowSummary,
        appointment_emails: data.appointmentEmails,
        share_alerts: data.shareAlerts,
      })
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

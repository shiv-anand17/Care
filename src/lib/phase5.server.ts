import { createServerFn } from "@tanstack/react-start";
import { getSessionUserFn, type AppRole } from "./auth.server";
import { mapAppointmentRow, type AppointmentItem } from "./phase4-mappers";
import {
  canAdminCancelAppointment,
  canAdminChangeAccountStatus,
  validateDoctorProfileInput,
  type AdminOverviewStats,
  type AdminUserItem,
  type DoctorProfileUpdateInput,
} from "./phase5-mappers";
import { getSupabaseAdminClient } from "./supabase/admin.server";
import { createSupabaseServerClient } from "./supabase/server.server";

// ============================================================================
// P5.2 — Doctor Profile & Availability Management
// ============================================================================

export const updateDoctorProfileFn = createServerFn({ method: "POST" })
  .inputValidator((input: DoctorProfileUpdateInput) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") {
      return { ok: false, error: "Only authenticated doctors can update doctor profiles." };
    }

    const validation = validateDoctorProfileInput(data);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const { cleaned } = validation;
    const supabase = createSupabaseServerClient();

    const [{ error: profileErr }, { error: doctorErr }] = await Promise.all([
      supabase
        .from("profiles")
        .update({
          full_name: cleaned.fullName,
          phone: cleaned.phone || null,
        })
        .eq("id", user.id),
      supabase
        .from("doctor_profiles")
        .update({
          specialization: cleaned.specialization,
          qualifications: cleaned.qualifications || null,
          experience_years: cleaned.experienceYears,
          clinic_name: cleaned.clinicName,
          city: cleaned.city,
          area: cleaned.area || null,
          fee: cleaned.fee,
          available_times: cleaned.availableTimes,
        })
        .eq("user_id", user.id),
    ]);

    if (profileErr || doctorErr) {
      return {
        ok: false,
        error: profileErr?.message ?? doctorErr?.message ?? "Could not update doctor profile.",
      };
    }

    return { ok: true };
  });

// ============================================================================
// P5.3 — Admin User Management
// ============================================================================

export const getAdminUsersFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ currentAdminId: string; users: AdminUserItem[] }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") {
      return { currentAdminId: "", users: [] };
    }

    const supabase = createSupabaseServerClient();
    const [{ data: profiles }, { data: roles }, { data: patients }, { data: doctors }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, phone, is_active, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("patient_profiles").select("user_id, patient_uid"),
        supabase
          .from("doctor_profiles")
          .select("user_id, specialization, registration_number, verified"),
      ]);

    const roleMap = new Map<string, AppRole>();
    for (const r of roles ?? []) roleMap.set(r.user_id as string, r.role as AppRole);

    const patientUidMap = new Map<string, string>();
    for (const p of patients ?? []) patientUidMap.set(p.user_id as string, p.patient_uid as string);

    const doctorMap = new Map<
      string,
      { specialization: string; registrationNumber: string; verified: boolean }
    >();
    for (const d of doctors ?? []) {
      doctorMap.set(d.user_id as string, {
        specialization: d.specialization as string,
        registrationNumber: d.registration_number as string,
        verified: Boolean(d.verified),
      });
    }

    const users: AdminUserItem[] = (profiles ?? []).map((p) => {
      const id = p.id as string;
      const role = roleMap.get(id) ?? "patient";
      const uid = patientUidMap.get(id);
      const doc = doctorMap.get(id);
      return {
        id,
        fullName: p.full_name as string,
        email: p.email as string,
        phone: (p.phone as string | null) ?? null,
        role,
        isActive: (p.is_active as boolean | undefined) ?? true,
        createdAt: p.created_at as string,
        ...(uid ? { patientUid: uid } : {}),
        ...(doc
          ? {
              specialization: doc.specialization,
              registrationNumber: doc.registrationNumber,
              verified: doc.verified,
            }
          : {}),
      };
    });

    return { currentAdminId: user.id, users };
  },
);

export const setUserActiveStatusFn = createServerFn({ method: "POST" })
  .inputValidator((input: { targetUserId: string; isActive: boolean }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") {
      return { ok: false, error: "Forbidden: admin role required." };
    }

    if (!canAdminChangeAccountStatus(user.id, data.targetUserId)) {
      return { ok: false, error: "You cannot suspend or reactivate your own account." };
    }

    const supabase = createSupabaseServerClient();
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.targetUserId)
      .maybeSingle();

    const targetRole = roleRow?.role as AppRole | undefined;
    if (!targetRole) {
      return { ok: false, error: "Target user account not found." };
    }

    const { error } = await supabase
      .from("profiles")
      .update({ is_active: data.isActive })
      .eq("id", data.targetUserId);

    if (error) {
      return { ok: false, error: error.message };
    }

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: targetRole === "patient" ? data.targetUserId : null,
      doctor_id: targetRole === "doctor" ? data.targetUserId : null,
      actor_id: user.id,
      event_type: "account_status_changed",
      metadata: { target_user_id: data.targetUserId, is_active: data.isActive },
    });

    return { ok: true };
  });

// ============================================================================
// P5.4 — Admin Appointment Oversight
// ============================================================================

export const getAdminAppointmentsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AppointmentItem[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") return [];

    const supabase = createSupabaseServerClient();
    const [{ data: rows }, { data: profiles }, { data: patients }, { data: doctors }] =
      await Promise.all([
        supabase
          .from("appointments")
          .select("id, doctor_id, patient_id, appointment_date, appointment_time, reason, status")
          .order("appointment_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("profiles").select("id, full_name"),
        supabase.from("patient_profiles").select("user_id, patient_uid"),
        supabase.from("doctor_profiles").select("user_id, specialization, clinic_name, area, city"),
      ]);

    const nameMap = new Map<string, string>();
    for (const p of profiles ?? []) nameMap.set(p.id as string, p.full_name as string);

    const uidMap = new Map<string, string>();
    for (const pp of patients ?? []) uidMap.set(pp.user_id as string, pp.patient_uid as string);

    const docMap = new Map<string, { spec: string; clinic: string }>();
    for (const d of doctors ?? []) {
      const loc = (d.area as string | null) || (d.city as string);
      docMap.set(d.user_id as string, {
        spec: d.specialization as string,
        clinic: loc ? `${d.clinic_name as string}, ${loc}` : (d.clinic_name as string),
      });
    }

    return (rows ?? []).map((r) => {
      const doc = docMap.get(r.doctor_id as string);
      const patientName = nameMap.get(r.patient_id as string);
      const patientUid = uidMap.get(r.patient_id as string);
      return mapAppointmentRow({
        id: r.id as string,
        doctor_id: r.doctor_id as string,
        doctorName: nameMap.get(r.doctor_id as string) ?? "Doctor",
        specialization: doc?.spec ?? "",
        clinic: doc?.clinic ?? "",
        patient_id: r.patient_id as string,
        ...(patientName ? { patientName } : {}),
        ...(patientUid ? { patientUid } : {}),
        appointment_date: r.appointment_date as string,
        appointment_time: r.appointment_time as string,
        reason: (r.reason as string | null) ?? null,
        status: r.status as string,
      });
    });
  },
);

export const adminCancelAppointmentFn = createServerFn({ method: "POST" })
  .inputValidator((input: { appointmentId: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") {
      return { ok: false, error: "Forbidden: admin role required." };
    }

    const supabase = createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("appointments")
      .select("id, patient_id, doctor_id, status")
      .eq("id", data.appointmentId)
      .maybeSingle();

    if (!existing) {
      return { ok: false, error: "Appointment not found." };
    }
    if (!canAdminCancelAppointment(existing.status as string)) {
      return { ok: false, error: "Only upcoming appointments can be cancelled." };
    }

    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", existing.id)
      .eq("status", "upcoming");

    if (error) {
      return { ok: false, error: error.message };
    }

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: existing.patient_id,
      doctor_id: existing.doctor_id,
      actor_id: user.id,
      event_type: "appointment_cancelled_by_admin",
      metadata: { appointment_id: existing.id },
    });

    return { ok: true };
  });

// ============================================================================
// P5.5 — Admin Overview Dashboard Stats
// ============================================================================

export const getAdminOverviewFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminOverviewStats | null> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "admin") return null;

    const supabase = createSupabaseServerClient();
    const [{ data: roles }, { data: profiles }, { data: doctors }, { data: appointments }] =
      await Promise.all([
        supabase.from("user_roles").select("role"),
        supabase.from("profiles").select("is_active"),
        supabase.from("doctor_profiles").select("verified"),
        supabase.from("appointments").select("status"),
      ]);

    const totalPatients = (roles ?? []).filter((r) => r.role === "patient").length;
    const totalDoctors = (roles ?? []).filter((r) => r.role === "doctor").length;
    const verifiedDoctors = (doctors ?? []).filter((d) => Boolean(d.verified)).length;
    const pendingDoctors = (doctors ?? []).length - verifiedDoctors;

    const activeAccounts = (profiles ?? []).filter((p) => p.is_active !== false).length;
    const suspendedAccounts = (profiles ?? []).filter((p) => p.is_active === false).length;

    const totalAppointments = (appointments ?? []).length;
    const upcomingAppointments = (appointments ?? []).filter((a) => a.status === "upcoming").length;
    const completedAppointments = (appointments ?? []).filter((a) => a.status === "completed").length;
    const cancelledAppointments = (appointments ?? []).filter((a) => a.status === "cancelled").length;

    return {
      totalPatients,
      totalDoctors,
      pendingDoctors,
      verifiedDoctors,
      activeAccounts,
      suspendedAccounts,
      totalAppointments,
      upcomingAppointments,
      completedAppointments,
      cancelledAppointments,
    };
  },
);

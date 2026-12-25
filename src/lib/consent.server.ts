import { randomUUID } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { PATIENT_UID_PATTERN } from "./auth-schemas";
import { getSessionUserFn } from "./auth.server";
import {
  deliverOtpToPatientEmail,
  generateSecureOtp,
  hashOtp,
  maskEmail,
  verifyOtpHash,
} from "./otp-delivery.server";
import { getSupabaseAdminClient } from "./supabase/admin.server";
import { createSupabaseServerClient } from "./supabase/server.server";

const OTP_TTL_MINUTES = 10;
const SESSION_TTL_MINUTES = 20;

export type RequestAccessResult =
  | { ok: true; requestId: string; expiresAt: string; maskedEmail: string }
  | { ok: false; error: string };

export type VerifyOtpResult =
  | { ok: true; sessionId: string; startedAt: string; expiresAt: string }
  | { ok: false; error: string };

export type ActivePatientRecordResult =
  | {
      active: true;
      session: { id: string; startedAt: string; expiresAt: string };
      patient: {
        uid: string;
        fullName: string;
        email: string;
        phone: string | null;
        age: number | null;
        gender: string | null;
        bloodGroup: string | null;
        address: string | null;
        emergencyContact: string | null;
      };
    }
  | { active: false; reason: string };

export type PatientAccessSessionItem = {
  id: string;
  doctorName: string;
  clinicName: string;
  specialization: string;
  startedAt: string;
  expiresAt: string;
  revokedAt: string | null;
  endedAt: string | null;
};

export type PatientAuditLogItem = {
  id: string;
  eventType: string;
  createdAt: string;
  metadata: Record<string, string | number | boolean | null>;
};

export const requestPatientAccessFn = createServerFn({ method: "POST" })
  .inputValidator((input: { patientUid: string }) => input)
  .handler(async ({ data }): Promise<RequestAccessResult> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") {
      return { ok: false, error: "Only authenticated doctors can request patient access." };
    }
    if (!user.doctorProfile?.verified) {
      return { ok: false, error: "Your doctor account must be verified by an admin before requesting records." };
    }

    const cleanedUid = data.patientUid.trim().toUpperCase();
    if (!PATIENT_UID_PATTERN.test(cleanedUid)) {
      return { ok: false, error: "Enter a valid Patient UID (e.g. PT-8F3K2A)." };
    }

    const admin = getSupabaseAdminClient();
    const { data: patientRow, error: lookupError } = await admin
      .from("patient_profiles")
      .select("user_id, patient_uid, profiles!inner(full_name, email)")
      .eq("patient_uid", cleanedUid)
      .maybeSingle();

    if (lookupError || !patientRow) {
      return { ok: false, error: `No patient account found for UID ${cleanedUid}.` };
    }

    const profileJoin = Array.isArray(patientRow.profiles)
      ? patientRow.profiles[0]
      : patientRow.profiles;
    const patientEmail = (profileJoin?.email as string | undefined)?.trim() ?? "";
    const patientName = (profileJoin?.full_name as string | undefined)?.trim() ?? "Patient";

    if (!patientEmail) {
      return { ok: false, error: "Patient does not have a verified email address for OTP delivery." };
    }

    const requestId = randomUUID();
    const otp = generateSecureOtp();
    const otpHash = hashOtp(requestId, otp);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

    const { error: insertError } = await admin.from("patient_access_requests").insert({
      id: requestId,
      patient_id: patientRow.user_id,
      doctor_id: user.id,
      patient_uid: cleanedUid,
      otp_hash: otpHash,
      delivery_channel: "email",
      delivery_status: "pending",
      expires_at: expiresAt,
    });

    if (insertError) {
      return { ok: false, error: "Could not create access request." };
    }

    await admin.from("access_audit_logs").insert({
      patient_id: patientRow.user_id,
      doctor_id: user.id,
      actor_id: user.id,
      event_type: "otp_requested",
      metadata: { request_id: requestId, patient_uid: cleanedUid },
    });

    const delivery = await deliverOtpToPatientEmail({
      toEmail: patientEmail,
      patientName,
      doctorName: user.fullName,
      otp,
      expiresMinutes: OTP_TTL_MINUTES,
    });

    if (!delivery.sent) {
      await admin
        .from("patient_access_requests")
        .update({ delivery_status: "failed" })
        .eq("id", requestId);

      await admin.from("access_audit_logs").insert({
        patient_id: patientRow.user_id,
        doctor_id: user.id,
        actor_id: user.id,
        event_type: "otp_delivery_failed",
        metadata: { request_id: requestId, reason: delivery.reason },
      });

      return { ok: false, error: delivery.reason };
    }

    await admin
      .from("patient_access_requests")
      .update({ delivery_status: "sent" })
      .eq("id", requestId);

    return {
      ok: true,
      requestId,
      expiresAt,
      maskedEmail: maskEmail(patientEmail),
    };
  });

export const verifyPatientOtpFn = createServerFn({ method: "POST" })
  .inputValidator((input: { requestId: string; otp: string }) => input)
  .handler(async ({ data }): Promise<VerifyOtpResult> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") {
      return { ok: false, error: "Only authenticated doctors can verify OTP requests." };
    }
    if (!user.doctorProfile?.verified) {
      return { ok: false, error: "Your doctor account is not verified." };
    }

    const otp = data.otp.trim();
    if (!/^\d{6}$/.test(otp)) {
      return { ok: false, error: "Enter the 6-digit OTP code." };
    }

    const admin = getSupabaseAdminClient();
    const { data: reqRow, error: reqError } = await admin
      .from("patient_access_requests")
      .select("id, patient_id, doctor_id, otp_hash, delivery_status, attempts, max_attempts, expires_at, verified_at")
      .eq("id", data.requestId)
      .eq("doctor_id", user.id)
      .maybeSingle();

    if (reqError || !reqRow) {
      return { ok: false, error: "Access request not found." };
    }
    if (reqRow.verified_at) {
      return { ok: false, error: "This OTP has already been used." };
    }
    if (reqRow.delivery_status !== "sent") {
      return { ok: false, error: "OTP was not delivered for this request." };
    }
    if (Date.now() >= new Date(reqRow.expires_at as string).getTime()) {
      return { ok: false, error: "This OTP has expired. Request a new code." };
    }
    if ((reqRow.attempts as number) >= (reqRow.max_attempts as number)) {
      return { ok: false, error: "Maximum OTP attempts exceeded. Request a new code." };
    }

    const valid = verifyOtpHash(reqRow.id as string, otp, reqRow.otp_hash as string);
    if (!valid) {
      await admin
        .from("patient_access_requests")
        .update({ attempts: (reqRow.attempts as number) + 1 })
        .eq("id", reqRow.id);

      await admin.from("access_audit_logs").insert({
        patient_id: reqRow.patient_id,
        doctor_id: user.id,
        actor_id: user.id,
        event_type: "otp_failed",
        metadata: { request_id: reqRow.id },
      });

      return { ok: false, error: "Invalid OTP code. Please check with the patient and try again." };
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + SESSION_TTL_MINUTES * 60 * 1000);
    const sessionId = randomUUID();

    const { error: verifyUpdateError } = await admin
      .from("patient_access_requests")
      .update({ verified_at: startedAt.toISOString() })
      .eq("id", reqRow.id);

    if (verifyUpdateError) {
      return { ok: false, error: "Could not mark OTP verified." };
    }

    const { error: sessionError } = await admin.from("patient_access_sessions").insert({
      id: sessionId,
      request_id: reqRow.id,
      patient_id: reqRow.patient_id,
      doctor_id: user.id,
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    });

    if (sessionError) {
      return { ok: false, error: "Could not start access session." };
    }

    await admin.from("access_audit_logs").insert([
      {
        patient_id: reqRow.patient_id,
        doctor_id: user.id,
        actor_id: user.id,
        session_id: sessionId,
        event_type: "otp_verified",
        metadata: { request_id: reqRow.id },
      },
      {
        patient_id: reqRow.patient_id,
        doctor_id: user.id,
        actor_id: user.id,
        session_id: sessionId,
        event_type: "session_started",
        metadata: { expires_at: expiresAt.toISOString() },
      },
    ]);

    return {
      ok: true,
      sessionId,
      startedAt: startedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
  });

export const getDoctorActivePatientRecordFn = createServerFn({ method: "GET" })
  .inputValidator((input: { sessionId: string; logView?: boolean }) => input)
  .handler(async ({ data }): Promise<ActivePatientRecordResult> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") {
      return { active: false, reason: "Unauthorized" };
    }

    // Use the doctor's authenticated Supabase client so RLS enforces consent and expiry.
    const supabase = createSupabaseServerClient();
    const { data: sessionRow, error: sessionErr } = await supabase
      .from("patient_access_sessions")
      .select("id, patient_id, started_at, expires_at, revoked_at, ended_at")
      .eq("id", data.sessionId)
      .eq("doctor_id", user.id)
      .maybeSingle();

    if (sessionErr || !sessionRow) {
      return { active: false, reason: "Access session not found." };
    }
    if (sessionRow.revoked_at) {
      return { active: false, reason: "The patient revoked your access." };
    }
    if (sessionRow.ended_at) {
      return { active: false, reason: "You ended this access session." };
    }
    if (Date.now() >= new Date(sessionRow.expires_at as string).getTime()) {
      return { active: false, reason: "Your 20-minute access session has expired." };
    }

    // RLS on patient_profiles & profiles uses has_active_patient_access(auth.uid(), user_id)
    const [{ data: pp }, { data: baseProfile }] = await Promise.all([
      supabase
        .from("patient_profiles")
        .select("patient_uid, age, gender, blood_group, address, emergency_contact")
        .eq("user_id", sessionRow.patient_id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, email, phone")
        .eq("id", sessionRow.patient_id)
        .maybeSingle(),
    ]);

    if (!pp || !baseProfile) {
      return { active: false, reason: "Access denied or session expired." };
    }

    if (data.logView) {
      const admin = getSupabaseAdminClient();
      await admin.from("access_audit_logs").insert({
        patient_id: sessionRow.patient_id,
        doctor_id: user.id,
        actor_id: user.id,
        session_id: sessionRow.id,
        event_type: "record_viewed",
        metadata: { patient_uid: pp.patient_uid },
      });
    }

    return {
      active: true,
      session: {
        id: sessionRow.id as string,
        startedAt: sessionRow.started_at as string,
        expiresAt: sessionRow.expires_at as string,
      },
      patient: {
        uid: pp.patient_uid as string,
        fullName: baseProfile.full_name as string,
        email: baseProfile.email as string,
        phone: (baseProfile.phone as string | null) ?? null,
        age: (pp.age as number | null) ?? null,
        gender: (pp.gender as string | null) ?? null,
        bloodGroup: (pp.blood_group as string | null) ?? null,
        address: (pp.address as string | null) ?? null,
        emergencyContact: (pp.emergency_contact as string | null) ?? null,
      },
    };
  });

export const endDoctorSessionFn = createServerFn({ method: "POST" })
  .inputValidator((input: { sessionId: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") return { ok: false };

    const supabase = createSupabaseServerClient();
    const endedAt = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from("patient_access_sessions")
      .update({ ended_at: endedAt })
      .eq("id", data.sessionId)
      .eq("doctor_id", user.id)
      .is("ended_at", null)
      .select("id, patient_id")
      .maybeSingle();

    if (error || !updated) return { ok: false };

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: updated.patient_id,
      doctor_id: user.id,
      actor_id: user.id,
      session_id: updated.id,
      event_type: "session_ended_by_doctor",
      metadata: { ended_at: endedAt },
    });

    return { ok: true };
  });

export const getPatientAccessLogFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ sessions: PatientAccessSessionItem[]; logs: PatientAuditLogItem[] }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return { sessions: [], logs: [] };
    }

    const supabase = createSupabaseServerClient();
    const [{ data: sessionRows }, { data: logRows }] = await Promise.all([
      supabase
        .from("patient_access_sessions")
        .select("id, doctor_id, started_at, expires_at, revoked_at, ended_at")
        .eq("patient_id", user.id)
        .order("started_at", { ascending: false })
        .limit(30),
      supabase
        .from("access_audit_logs")
        .select("id, event_type, created_at, metadata")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const doctorIds = [...new Set((sessionRows ?? []).map((s) => s.doctor_id as string))];
    const doctorInfo = new Map<string, { name: string; clinic: string; spec: string }>();

    if (doctorIds.length > 0) {
      const admin = getSupabaseAdminClient();
      const { data: docs } = await admin
        .from("doctor_profiles")
        .select("user_id, specialization, clinic_name, profiles!inner(full_name)")
        .in("user_id", doctorIds);

      for (const d of docs ?? []) {
        const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
        doctorInfo.set(d.user_id as string, {
          name: (p?.full_name as string | undefined) ?? "Doctor",
          clinic: (d.clinic_name as string | undefined) ?? "",
          spec: (d.specialization as string | undefined) ?? "",
        });
      }
    }

    return {
      sessions: (sessionRows ?? []).map((s) => {
        const info = doctorInfo.get(s.doctor_id as string);
        return {
          id: s.id as string,
          doctorName: info?.name ?? "Doctor",
          clinicName: info?.clinic ?? "",
          specialization: info?.spec ?? "",
          startedAt: s.started_at as string,
          expiresAt: s.expires_at as string,
          revokedAt: (s.revoked_at as string | null) ?? null,
          endedAt: (s.ended_at as string | null) ?? null,
        };
      }),
      logs: (logRows ?? []).map((l) => ({
        id: l.id as string,
        eventType: l.event_type as string,
        createdAt: l.created_at as string,
        metadata: (l.metadata as Record<string, string | number | boolean | null> | null) ?? {},
      })),
    };
  },
);

export const revokePatientSessionFn = createServerFn({ method: "POST" })
  .inputValidator((input: { sessionId: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false };

    const supabase = createSupabaseServerClient();
    const revokedAt = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from("patient_access_sessions")
      .update({ revoked_at: revokedAt })
      .eq("id", data.sessionId)
      .eq("patient_id", user.id)
      .is("revoked_at", null)
      .select("id, doctor_id")
      .maybeSingle();

    if (error || !updated) return { ok: false };

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: user.id,
      doctor_id: updated.doctor_id,
      actor_id: user.id,
      session_id: updated.id,
      event_type: "session_revoked_by_patient",
      metadata: { revoked_at: revokedAt },
    });

    return { ok: true };
  });

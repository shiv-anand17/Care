import { randomUUID } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import type { Medicine, Prescription } from "@/data/mock";
import {
  documentCategories,
  historySections,
  type DocumentCategory,
  type HistoryKey,
  type LockerDocument,
  type MedicalHistory,
} from "@/data/patient-mock";
import { getSessionUserFn } from "./auth.server";
import {
  formatClinicalDate,
  groupHistoryRows,
  mapDocumentRow,
  mapPrescriptionRow,
  sanitizeStorageFilename,
  type ConsultationView,
  type HistoryItemRow,
  type HistoryListMap,
} from "./clinical-mappers";
import { newId } from "./format";
import { validateUpload } from "./locker";
import { getSupabaseAdminClient } from "./supabase/admin.server";
import { createSupabaseServerClient } from "./supabase/server.server";

const STORAGE_BUCKET = "medical-documents";
const validCategories = new Set<string>(historySections.map((s) => s.key));
const validDocCategories = new Set<string>(documentCategories);

async function loadDoctorDirectory(doctorIds: string[]) {
  const map = new Map<string, { name: string; specialization: string; clinic: string }>();
  if (doctorIds.length === 0) return map;

  const admin = getSupabaseAdminClient();
  const { data } = await admin
    .from("doctor_profiles")
    .select("user_id, specialization, clinic_name, profiles!inner(full_name)")
    .in("user_id", doctorIds);

  for (const row of data ?? []) {
    const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    map.set(row.user_id as string, {
      name: (p?.full_name as string | undefined) ?? "Doctor",
      specialization: (row.specialization as string | undefined) ?? "",
      clinic: (row.clinic_name as string | undefined) ?? "",
    });
  }
  return map;
}

async function fetchPatientClinicalRecords(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  patientId: string,
  patientUid?: string,
): Promise<{ consultations: ConsultationView[]; prescriptions: Prescription[] }> {
  const [{ data: consultRows }, { data: rxRows }] = await Promise.all([
    supabase
      .from("consultations")
      .select("id, doctor_id, visit_date, reason, diagnosis, clinical_notes, created_at")
      .eq("patient_id", patientId)
      .order("visit_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("prescriptions")
      .select(
        "id, rx_code, doctor_id, consultation_id, diagnosis, notes, prescribed_at, created_at, prescription_medicines(name, dosage, frequency, duration, instructions, sort_order)",
      )
      .eq("patient_id", patientId)
      .order("prescribed_at", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const doctorIds = [
    ...new Set([
      ...(consultRows ?? []).map((c) => c.doctor_id as string),
      ...(rxRows ?? []).map((r) => r.doctor_id as string),
    ]),
  ];
  const doctors = await loadDoctorDirectory(doctorIds);

  const consultations: ConsultationView[] = (consultRows ?? []).map((c) => {
    const doc = doctors.get(c.doctor_id as string);
    return {
      id: c.id as string,
      visitDate: formatClinicalDate(c.visit_date as string),
      reason: (c.reason as string | null) ?? null,
      diagnosis: c.diagnosis as string,
      clinicalNotes: (c.clinical_notes as string | null) ?? null,
      doctorName: doc?.name ?? "Doctor",
      specialization: doc?.specialization ?? "",
      clinicName: doc?.clinic ?? "",
      createdAt: c.created_at as string,
    };
  });

  const prescriptions: Prescription[] = (rxRows ?? []).map((r) => {
    const doc = doctors.get(r.doctor_id as string);
    const rawMeds = Array.isArray(r.prescription_medicines) ? r.prescription_medicines : [];
    const medicines: Medicine[] = [...rawMeds]
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
      .map((m) => ({
        name: m.name as string,
        dosage: m.dosage as string,
        frequency: m.frequency as string,
        duration: m.duration as string,
      }));

    return mapPrescriptionRow({
      rx_code: r.rx_code as string,
      ...(patientUid ? { patient_uid: patientUid } : {}),
      prescribed_at: r.prescribed_at as string,
      diagnosis: r.diagnosis as string,
      notes: (r.notes as string | null) ?? null,
      doctorName: doc?.name ?? "Doctor",
      specialization: doc?.specialization ?? "",
      clinicName: doc?.clinic ?? "",
      medicines,
    });
  });

  return { consultations, prescriptions };
}

// ============================================================================
// Patient Clinical Server Functions
// ============================================================================

export const updatePatientProfileFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      fullName: string;
      phone: string;
      age: string;
      gender: string;
      bloodGroup: string;
      address: string;
      emergencyContact: string;
    }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return { ok: false, error: "Unauthorized" };
    }

    const fullName = data.fullName.trim();
    if (fullName.length < 2) {
      return { ok: false, error: "Full name must be at least 2 characters." };
    }

    const ageTrimmed = data.age.trim();
    const ageNum = ageTrimmed ? Number(ageTrimmed) : null;
    if (ageNum !== null && (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120)) {
      return { ok: false, error: "Age must be between 1 and 120." };
    }

    const supabase = createSupabaseServerClient();
    const [{ error: profileErr }, { error: patientErr }] = await Promise.all([
      supabase
        .from("profiles")
        .update({ full_name: fullName, phone: data.phone.trim() || null })
        .eq("id", user.id),
      supabase
        .from("patient_profiles")
        .update({
          age: ageNum,
          gender: data.gender.trim() || null,
          blood_group: data.bloodGroup.trim() || null,
          address: data.address.trim() || null,
          emergency_contact: data.emergencyContact.trim() || null,
        })
        .eq("user_id", user.id),
    ]);

    if (profileErr || patientErr) {
      return { ok: false, error: profileErr?.message ?? patientErr?.message ?? "Update failed." };
    }
    return { ok: true };
  });

export const getPatientHistoryFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ history: MedicalHistory; itemsByCategory: HistoryListMap }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return groupHistoryRows([]);
    }

    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("medical_history_items")
      .select("id, category, item_text, created_at")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: true });

    return groupHistoryRows((data ?? []) as HistoryItemRow[]);
  },
);

export const addPatientHistoryItemFn = createServerFn({ method: "POST" })
  .inputValidator((input: { category: HistoryKey; text: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };
    if (!validCategories.has(data.category)) return { ok: false, error: "Invalid category." };

    const text = data.text.trim().slice(0, 200);
    if (!text) return { ok: false, error: "Enter a value." };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase.from("medical_history_items").insert({
      patient_id: user.id,
      category: data.category,
      item_text: text,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });

export const removePatientHistoryItemFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false };

    const supabase = createSupabaseServerClient();
    const { error } = await supabase
      .from("medical_history_items")
      .delete()
      .eq("id", data.id)
      .eq("patient_id", user.id);

    return { ok: !error };
  });

export const getPatientRecordsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ consultations: ConsultationView[]; prescriptions: Prescription[] }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") {
      return { consultations: [], prescriptions: [] };
    }
    const supabase = createSupabaseServerClient();
    return fetchPatientClinicalRecords(supabase, user.id, user.patientProfile?.patientUid);
  },
);

export const getPatientDocumentsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<LockerDocument[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return [];

    const supabase = createSupabaseServerClient();
    const { data } = await supabase
      .from("medical_documents")
      .select("id, name, category, uploaded_at, size_bytes, mime_type")
      .eq("patient_id", user.id)
      .order("uploaded_at", { ascending: false });

    return (data ?? []).map((r) =>
      mapDocumentRow(
        r as {
          id: string;
          name: string;
          category: string;
          uploaded_at: string;
          size_bytes: number;
          mime_type: string;
        },
      ),
    );
  },
);

export const createPatientDocumentUploadFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { name: string; category: DocumentCategory; mimeType: string; sizeBytes: number }) => input,
  )
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; documentId: string; storagePath: string; token: string }
      | { ok: false; error: string }
    > => {
      const user = await getSessionUserFn();
      if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };
      if (!validDocCategories.has(data.category)) return { ok: false, error: "Invalid category." };

      const problem = validateUpload({
        name: data.name,
        type: data.mimeType,
        size: data.sizeBytes,
      });
      if (problem) return { ok: false, error: problem };

      const documentId = randomUUID();
      const safeName = sanitizeStorageFilename(data.name);
      const storagePath = `${user.id}/${documentId}/${safeName}`;

      const supabase = createSupabaseServerClient();
      const { data: signed, error: signError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUploadUrl(storagePath);

      if (signError || !signed) {
        return {
          ok: false,
          error: signError?.message ?? "Could not prepare storage upload. Ensure the medical-documents bucket exists.",
        };
      }

      const { error: metaError } = await supabase.from("medical_documents").insert({
        id: documentId,
        patient_id: user.id,
        name: data.name.trim().slice(0, 255),
        category: data.category,
        storage_path: storagePath,
        mime_type: data.mimeType,
        size_bytes: data.sizeBytes,
      });

      if (metaError) {
        return { ok: false, error: metaError.message };
      }

      const admin = getSupabaseAdminClient();
      await admin.from("access_audit_logs").insert({
        patient_id: user.id,
        actor_id: user.id,
        event_type: "document_uploaded",
        metadata: { document_id: documentId, category: data.category },
      });

      return {
        ok: true,
        documentId,
        storagePath,
        token: signed.token,
      };
    },
  );

export const getPatientDocumentSignedUrlFn = createServerFn({ method: "GET" })
  .inputValidator((input: { documentId: string; download?: boolean }) => input)
  .handler(async ({ data }): Promise<{ ok: true; url: string } | { ok: false; error: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const supabase = createSupabaseServerClient();
    const { data: doc } = await supabase
      .from("medical_documents")
      .select("id, name, storage_path")
      .eq("id", data.documentId)
      .eq("patient_id", user.id)
      .maybeSingle();

    if (!doc) return { ok: false, error: "Document not found." };

    const { data: signed, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(doc.storage_path as string, 120, data.download ? { download: doc.name as string } : undefined);

    if (error || !signed?.signedUrl) {
      return { ok: false, error: error?.message ?? "Could not generate download link." };
    }
    return { ok: true, url: signed.signedUrl };
  });

export const deletePatientDocumentFn = createServerFn({ method: "POST" })
  .inputValidator((input: { documentId: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "patient") return { ok: false, error: "Unauthorized" };

    const supabase = createSupabaseServerClient();
    const { data: doc } = await supabase
      .from("medical_documents")
      .select("id, storage_path")
      .eq("id", data.documentId)
      .eq("patient_id", user.id)
      .maybeSingle();

    if (!doc) return { ok: false, error: "Document not found." };

    await supabase.storage.from(STORAGE_BUCKET).remove([doc.storage_path as string]);
    const { error } = await supabase
      .from("medical_documents")
      .delete()
      .eq("id", doc.id)
      .eq("patient_id", user.id);

    if (error) return { ok: false, error: error.message };

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: user.id,
      actor_id: user.id,
      event_type: "document_deleted",
      metadata: { document_id: doc.id },
    });

    return { ok: true };
  });

// ============================================================================
// Doctor Clinical Server Functions
// ============================================================================

export type DoctorPatientSummary = {
  uid: string;
  name: string;
  age: number | null;
  gender: string | null;
  lastVisit: string;
  reason: string;
};

export const getDoctorPatientsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<DoctorPatientSummary[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor" || !user.doctorProfile?.verified) return [];

    // Use the doctor's authenticated client (RLS) for consultations & sessions.
    const supabase = createSupabaseServerClient();
    const [{ data: consults }, { data: sessions }] = await Promise.all([
      supabase
        .from("consultations")
        .select("patient_id, visit_date, diagnosis")
        .eq("doctor_id", user.id)
        .order("visit_date", { ascending: false })
        .limit(40),
      supabase
        .from("patient_access_sessions")
        .select("patient_id, started_at")
        .eq("doctor_id", user.id)
        .order("started_at", { ascending: false })
        .limit(40),
    ]);

    const seen = new Map<string, { lastVisit: string; reason: string }>();
    for (const c of consults ?? []) {
      const pid = c.patient_id as string;
      if (!seen.has(pid)) {
        seen.set(pid, {
          lastVisit: formatClinicalDate(c.visit_date as string),
          reason: (c.diagnosis as string) || "Consultation",
        });
      }
    }
    for (const s of sessions ?? []) {
      const pid = s.patient_id as string;
      if (!seen.has(pid)) {
        seen.set(pid, {
          lastVisit: formatClinicalDate(s.started_at as string),
          reason: "OTP record access",
        });
      }
    }

    const patientIds = [...seen.keys()];
    if (patientIds.length === 0) return [];

    const admin = getSupabaseAdminClient();
    const { data: patients } = await admin
      .from("patient_profiles")
      .select("user_id, patient_uid, age, gender, profiles!inner(full_name)")
      .in("user_id", patientIds);

    return (patients ?? []).map((p) => {
      const base = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      const meta = seen.get(p.user_id as string);
      return {
        uid: p.patient_uid as string,
        name: (base?.full_name as string | undefined) ?? "Patient",
        age: (p.age as number | null) ?? null,
        gender: (p.gender as string | null) ?? null,
        lastVisit: meta?.lastVisit ?? "",
        reason: meta?.reason ?? "Consultation",
      };
    });
  },
);

export const getDoctorPrescriptionsFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<Prescription[]> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") return [];

    const supabase = createSupabaseServerClient();
    const { data: rxRows } = await supabase
      .from("prescriptions")
      .select(
        "id, rx_code, patient_id, diagnosis, notes, prescribed_at, created_at, prescription_medicines(name, dosage, frequency, duration, sort_order)",
      )
      .eq("doctor_id", user.id)
      .order("prescribed_at", { ascending: false })
      .order("created_at", { ascending: false });

    const patientIds = [...new Set((rxRows ?? []).map((r) => r.patient_id as string))];
    const patientUids = new Map<string, string>();
    if (patientIds.length > 0) {
      const admin = getSupabaseAdminClient();
      const { data: ppRows } = await admin
        .from("patient_profiles")
        .select("user_id, patient_uid")
        .in("user_id", patientIds);
      for (const pp of ppRows ?? []) {
        patientUids.set(pp.user_id as string, pp.patient_uid as string);
      }
    }

    return (rxRows ?? []).map((r) => {
      const rawMeds = Array.isArray(r.prescription_medicines) ? r.prescription_medicines : [];
      const medicines: Medicine[] = [...rawMeds]
        .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
        .map((m) => ({
          name: m.name as string,
          dosage: m.dosage as string,
          frequency: m.frequency as string,
          duration: m.duration as string,
        }));

      const uid = patientUids.get(r.patient_id as string);
      return mapPrescriptionRow({
        rx_code: r.rx_code as string,
        ...(uid ? { patient_uid: uid } : {}),
        prescribed_at: r.prescribed_at as string,
        diagnosis: r.diagnosis as string,
        notes: (r.notes as string | null) ?? null,
        doctorName: user.fullName,
        specialization: user.doctorProfile?.specialization ?? "",
        clinicName: user.doctorProfile?.clinicName ?? "",
        medicines,
      });
    });
  },
);

export const getDoctorPatientClinicalBundleFn = createServerFn({ method: "GET" })
  .inputValidator((input: { sessionId: string }) => input)
  .handler(
    async ({
      data,
    }): Promise<
      | {
          ok: true;
          history: MedicalHistory;
          documents: LockerDocument[];
          consultations: ConsultationView[];
          prescriptions: Prescription[];
        }
      | { ok: false; reason: string }
    > => {
      const user = await getSessionUserFn();
      if (!user || user.role !== "doctor") return { ok: false, reason: "Unauthorized" };
      if (!user.doctorProfile?.verified) return { ok: false, reason: "Doctor account is not verified." };

      const supabase = createSupabaseServerClient();
      const { data: sessionRow } = await supabase
        .from("patient_access_sessions")
        .select("patient_id, expires_at, revoked_at, ended_at")
        .eq("id", data.sessionId)
        .eq("doctor_id", user.id)
        .maybeSingle();

      if (
        !sessionRow ||
        sessionRow.revoked_at ||
        sessionRow.ended_at ||
        Date.now() >= new Date(sessionRow.expires_at as string).getTime()
      ) {
        return { ok: false, reason: "Consent session is inactive or expired." };
      }

      const patientId = sessionRow.patient_id as string;
      const [{ data: historyRows }, { data: docRows }, records] = await Promise.all([
        supabase
          .from("medical_history_items")
          .select("id, category, item_text, created_at")
          .eq("patient_id", patientId)
          .order("created_at", { ascending: true }),
        supabase
          .from("medical_documents")
          .select("id, name, category, uploaded_at, size_bytes, mime_type")
          .eq("patient_id", patientId)
          .order("uploaded_at", { ascending: false }),
        fetchPatientClinicalRecords(supabase, patientId),
      ]);

      return {
        ok: true,
        history: groupHistoryRows((historyRows ?? []) as HistoryItemRow[]).history,
        documents: (docRows ?? []).map((r) =>
          mapDocumentRow(
            r as {
              id: string;
              name: string;
              category: string;
              uploaded_at: string;
              size_bytes: number;
              mime_type: string;
            },
          ),
        ),
        consultations: records.consultations,
        prescriptions: records.prescriptions,
      };
    },
  );

export const getDoctorDocumentSignedUrlFn = createServerFn({ method: "GET" })
  .inputValidator((input: { sessionId: string; documentId: string; download?: boolean }) => input)
  .handler(async ({ data }): Promise<{ ok: true; url: string } | { ok: false; error: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") return { ok: false, error: "Unauthorized" };
    if (!user.doctorProfile?.verified) return { ok: false, error: "Doctor account is not verified." };

    const supabase = createSupabaseServerClient();
    const { data: sessionRow } = await supabase
      .from("patient_access_sessions")
      .select("id, patient_id, expires_at, revoked_at, ended_at")
      .eq("id", data.sessionId)
      .eq("doctor_id", user.id)
      .maybeSingle();

    if (
      !sessionRow ||
      sessionRow.revoked_at ||
      sessionRow.ended_at ||
      Date.now() >= new Date(sessionRow.expires_at as string).getTime()
    ) {
      return { ok: false, error: "Consent session expired or revoked." };
    }

    const { data: doc } = await supabase
      .from("medical_documents")
      .select("id, name, storage_path")
      .eq("id", data.documentId)
      .eq("patient_id", sessionRow.patient_id)
      .maybeSingle();

    if (!doc) return { ok: false, error: "Document not found or access denied." };

    const { data: signed, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(doc.storage_path as string, 120, data.download ? { download: doc.name as string } : undefined);

    if (error || !signed?.signedUrl) {
      return { ok: false, error: error?.message ?? "Could not generate document link." };
    }

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert({
      patient_id: sessionRow.patient_id,
      doctor_id: user.id,
      actor_id: user.id,
      session_id: sessionRow.id,
      event_type: "document_viewed",
      metadata: { document_id: doc.id },
    });

    return { ok: true, url: signed.signedUrl };
  });

export const createDoctorConsultationAndPrescriptionFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      sessionId: string;
      reason?: string;
      diagnosis: string;
      clinicalNotes?: string;
      medicines: Medicine[];
      adviceNotes?: string;
    }) => input,
  )
  .handler(async ({ data }): Promise<{ ok: true; rxCode: string } | { ok: false; error: string }> => {
    const user = await getSessionUserFn();
    if (!user || user.role !== "doctor") return { ok: false, error: "Unauthorized" };
    if (!user.doctorProfile?.verified) return { ok: false, error: "Doctor account is not verified." };
    if (!user.doctorProfile?.verified) return { ok: false, error: "Doctor account is not verified." };

    const diagnosis = data.diagnosis.trim();
    if (!diagnosis) return { ok: false, error: "Diagnosis is required." };
    const cleanMeds = data.medicines.filter((m) => m.name.trim());
    if (cleanMeds.length === 0) return { ok: false, error: "Add at least one medicine." };

    const supabase = createSupabaseServerClient();
    const { data: sessionRow } = await supabase
      .from("patient_access_sessions")
      .select("id, patient_id, expires_at, revoked_at, ended_at")
      .eq("id", data.sessionId)
      .eq("doctor_id", user.id)
      .maybeSingle();

    if (
      !sessionRow ||
      sessionRow.revoked_at ||
      sessionRow.ended_at ||
      Date.now() >= new Date(sessionRow.expires_at as string).getTime()
    ) {
      return { ok: false, error: "Your 20-minute consent session has expired or been revoked." };
    }

    const patientId = sessionRow.patient_id as string;
    const consultationId = randomUUID();
    const prescriptionId = randomUUID();
    const rxCode = newId("RX");

    const { error: consultErr } = await supabase.from("consultations").insert({
      id: consultationId,
      patient_id: patientId,
      doctor_id: user.id,
      session_id: sessionRow.id,
      reason: data.reason?.trim() || null,
      diagnosis,
      clinical_notes: data.clinicalNotes?.trim() || null,
    });

    if (consultErr) return { ok: false, error: consultErr.message };

    const { error: rxErr } = await supabase.from("prescriptions").insert({
      id: prescriptionId,
      rx_code: rxCode,
      patient_id: patientId,
      doctor_id: user.id,
      consultation_id: consultationId,
      diagnosis,
      notes: data.adviceNotes?.trim() || null,
    });

    if (rxErr) return { ok: false, error: rxErr.message };

    const { error: medsErr } = await supabase.from("prescription_medicines").insert(
      cleanMeds.map((m, idx) => ({
        prescription_id: prescriptionId,
        name: m.name.trim(),
        dosage: m.dosage.trim() || "As directed",
        frequency: m.frequency.trim() || "As directed",
        duration: m.duration.trim() || "As directed",
        sort_order: idx,
      })),
    );

    if (medsErr) return { ok: false, error: medsErr.message };

    const admin = getSupabaseAdminClient();
    await admin.from("access_audit_logs").insert([
      {
        patient_id: patientId,
        doctor_id: user.id,
        actor_id: user.id,
        session_id: sessionRow.id,
        event_type: "consultation_created",
        metadata: { consultation_id: consultationId },
      },
      {
        patient_id: patientId,
        doctor_id: user.id,
        actor_id: user.id,
        session_id: sessionRow.id,
        event_type: "prescription_created",
        metadata: { prescription_id: prescriptionId, rx_code: rxCode },
      },
    ]);

    return { ok: true, rxCode };
  });

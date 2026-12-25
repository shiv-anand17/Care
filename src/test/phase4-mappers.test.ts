import { describe, expect, it } from "vitest";
import { emptyHistory } from "@/lib/clinical-mappers";
import {
  mapAppointmentRow,
  mapReminderRow,
  mapVerifiedDoctorRow,
  recommendVerifiedDoctors,
} from "@/lib/phase4-mappers";

describe("phase 4 mappers", () => {
  it("maps verified doctor rows with sensible defaults", () => {
    const doc = mapVerifiedDoctorRow({
      user_id: "doc-1",
      fullName: "Dr. Meera Iyer",
      specialization: "General Physician",
      clinic_name: "CityCare Clinic",
      city: "Pune",
      registration_number: "MMC-2012-04821",
      verified: true,
    });
    expect(doc.area).toBe("Pune");
    expect(doc.fee).toBe(500);
    expect(doc.times.length).toBeGreaterThan(0);
    expect(doc.verified).toBe(true);
  });

  it("recommends only verified doctors matching patient history", () => {
    const verifiedPulmo = mapVerifiedDoctorRow({
      user_id: "doc-2",
      fullName: "Dr. Ananya Desai",
      specialization: "Pulmonologist",
      clinic_name: "Breathe Well",
      city: "Pune",
      registration_number: "MMC-2010-03365",
      verified: true,
    });
    const unverifiedPulmo = mapVerifiedDoctorRow({
      user_id: "doc-3",
      fullName: "Dr. Unverified",
      specialization: "Pulmonologist",
      clinic_name: "Test Clinic",
      city: "Pune",
      registration_number: "MMC-9999",
      verified: false,
    });

    const recs = recommendVerifiedDoctors(
      { ...emptyHistory(), conditions: ["Seasonal asthma"] },
      [verifiedPulmo, unverifiedPulmo],
    );
    expect(recs).toHaveLength(1);
    expect(recs[0]?.doctors.map((d) => d.id)).toEqual(["doc-2"]);
  });

  it("maps appointment and reminder rows cleanly", () => {
    const appt = mapAppointmentRow({
      id: "ap-1",
      doctor_id: "doc-1",
      doctorName: "Dr. Meera Iyer",
      specialization: "General Physician",
      clinic: "CityCare Clinic, Pune",
      patient_id: "pat-1",
      patientName: "Aarav Sharma",
      patientUid: "PT-8F3K2A",
      appointment_date: "2026-12-28",
      appointment_time: "10:00 AM",
      reason: "Checkup",
      status: "upcoming",
    });
    expect(appt.status).toBe("upcoming");
    expect(appt.patientUid).toBe("PT-8F3K2A");

    const rem = mapReminderRow({
      id: "rem-1",
      medicine: "Paracetamol 650 mg",
      dose: "1 tablet",
      time_label: "8:00 AM",
      note: null,
      taken: false,
    });
    expect(rem.note).toBe("");
    expect(rem.taken).toBe(false);
  });
});

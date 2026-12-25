import { describe, expect, it } from "vitest";
import {
  canAdminCancelAppointment,
  canAdminChangeAccountStatus,
  normalizeTimeSlots,
  validateDoctorProfileInput,
} from "@/lib/phase5-mappers";

describe("Phase 5 doctor profile & availability validation", () => {
  it("normalizes, deduplicates, and filters invalid time slots", () => {
    const slots = normalizeTimeSlots([
      "9:00 am",
      "09:00 AM",
      "invalid-time",
      "25:99 PM",
      "4:30 pm",
      "11:15 AM",
    ]);
    expect(slots).toEqual(["09:00 AM", "04:30 PM", "11:15 AM"]);
  });

  it("validates doctor profile input and rejects invalid fee, experience, or empty slots", () => {
    const valid = validateDoctorProfileInput({
      fullName: "Dr. Meera Iyer",
      phone: "+91 98765 43210",
      specialization: "General Physician",
      qualifications: "MBBS, MD",
      experienceYears: 14,
      clinicName: "CityCare Clinic",
      city: "Pune",
      area: "Baner",
      fee: 500,
      availableTimes: ["10:00 am", "4:00 pm"],
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.cleaned.availableTimes).toEqual(["10:00 AM", "04:00 PM"]);
    }

    const badExp = validateDoctorProfileInput({
      fullName: "Dr. Meera Iyer",
      phone: "",
      specialization: "General Physician",
      qualifications: "",
      experienceYears: -1,
      clinicName: "CityCare Clinic",
      city: "Pune",
      area: "",
      fee: 500,
      availableTimes: ["10:00 AM"],
    });
    expect(badExp.ok).toBe(false);

    const noSlots = validateDoctorProfileInput({
      fullName: "Dr. Meera Iyer",
      phone: "",
      specialization: "General Physician",
      qualifications: "",
      experienceYears: 5,
      clinicName: "CityCare Clinic",
      city: "Pune",
      area: "",
      fee: 500,
      availableTimes: ["not-a-time"],
    });
    expect(noSlots.ok).toBe(false);
  });
});

describe("Phase 5 admin authorization guards", () => {
  it("prevents admins from suspending or reactivating their own account", () => {
    expect(canAdminChangeAccountStatus("admin-1", "admin-1")).toBe(false);
    expect(canAdminChangeAccountStatus("admin-1", "user-2")).toBe(true);
    expect(canAdminChangeAccountStatus("", "user-2")).toBe(false);
  });

  it("allows admin cancellation only for upcoming appointments", () => {
    expect(canAdminCancelAppointment("upcoming")).toBe(true);
    expect(canAdminCancelAppointment("completed")).toBe(false);
    expect(canAdminCancelAppointment("cancelled")).toBe(false);
  });
});

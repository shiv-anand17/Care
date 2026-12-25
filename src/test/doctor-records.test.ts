import { describe, expect, it } from "vitest";
import { initialAppointments, initialPrescriptions, initialReminders } from "@/data/mock";
import { initialDocuments, initialHistory, initialProfile, initialSettings } from "@/data/patient-mock";
import type { DemoState } from "@/lib/demo-store";
import { knownPatientUids, resolveDemoPatient } from "@/lib/doctor-records";

const baseStore: DemoState = {
  prescriptions: initialPrescriptions,
  appointments: initialAppointments,
  reminders: initialReminders,
  profile: initialProfile,
  documents: initialDocuments,
  history: initialHistory,
  summaryDraft: null,
  summaryVersions: [],
  shares: [],
  activity: [],
  settings: initialSettings,
};

describe("doctor patient UID resolution", () => {
  it("resolves the live store patient UID including store history and documents", () => {
    const resolved = resolveDemoPatient("pt-8f3k2a", baseStore);
    expect(resolved).not.toBeNull();
    expect(resolved?.profile.name).toBe("Aarav Sharma");
    expect(resolved?.isLiveStorePatient).toBe(true);
    expect(resolved?.history.allergies).toContain("Penicillin");
    expect(resolved?.documents.length).toBeGreaterThan(0);
  });

  it("resolves other demo patients by UID without returning hardcoded Aarav Sharma", () => {
    const resolved = resolveDemoPatient("PT-4M9Q7C", baseStore);
    expect(resolved).not.toBeNull();
    expect(resolved?.profile.name).toBe("Priya Nair");
    expect(resolved?.isLiveStorePatient).toBe(false);
    expect(resolved?.history.conditions).toContain("Chronic migraine");
    expect(resolved?.prescriptions[0]?.diagnosis).toBe("Migraine follow-up");
  });

  it("returns null for unknown UIDs and lists known UIDs", () => {
    expect(resolveDemoPatient("PT-000000", baseStore)).toBeNull();
    expect(knownPatientUids(baseStore)).toContain("PT-8F3K2A");
    expect(knownPatientUids(baseStore)).toContain("PT-4M9Q7C");
  });
});

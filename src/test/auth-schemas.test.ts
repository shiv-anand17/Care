import { describe, expect, it } from "vitest";
import {
  PATIENT_UID_PATTERN,
  generatePatientUid,
  loginSchema,
  patientSignupSchema,
  validate,
} from "@/lib/auth-schemas";

const patient = {
  fullName: "Aarav Sharma",
  email: "aarav@example.com",
  phone: "+91 98765 43210",
  age: "32",
  gender: "Male",
  password: "secret123",
  confirmPassword: "secret123",
  terms: "true",
};

describe("auth form rules", () => {
  it("accepts a complete patient signup", () => {
    expect(validate(patientSignupSchema, patient)).toEqual({});
  });

  it("rejects a patient signup whose passwords differ", () => {
    const errors = validate(patientSignupSchema, { ...patient, confirmPassword: "secret124" });
    expect(errors["confirmPassword"]).toBe("Passwords do not match");
  });

  it("requires the terms checkbox", () => {
    expect(validate(patientSignupSchema, { ...patient, terms: "" })["terms"]).toBeDefined();
  });

  it("rejects a login with a malformed email", () => {
    expect(validate(loginSchema, { email: "not-an-email", password: "x" })["email"]).toBeDefined();
  });

  it("generates patient UIDs shaped like PT-8F3K2A", () => {
    expect("PT-8F3K2A").toMatch(PATIENT_UID_PATTERN);
    for (let i = 0; i < 20; i++) expect(generatePatientUid()).toMatch(PATIENT_UID_PATTERN);
  });
});

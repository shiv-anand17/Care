import { z } from "zod";

const email = z.string().trim().min(1, "Email is required").email("Enter a valid email address").max(255);
const fullName = z.string().trim().min(2, "Enter your full name").max(100);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{10,15}$/, "Enter a valid phone number");
const newPassword = z.string().min(8, "Use at least 8 characters").max(128);
const required = (message: string, max = 120) => z.string().trim().min(1, message).max(max);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(128),
});

export const patientSignupSchema = z
  .object({
    fullName,
    email,
    phone,
    age: z.string().refine((v) => /^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 120, {
      message: "Enter a valid age",
    }),
    gender: required("Select your gender"),
    password: newPassword,
    confirmPassword: z.string().min(1, "Confirm your password"),
    terms: z.string().refine((v) => v === "true", { message: "Please accept the terms to continue" }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const doctorSignupSchema = z.object({
  fullName,
  email,
  phone,
  specialization: required("Select a specialization"),
  registrationNumber: required("Enter your medical registration number", 40),
  clinic: required("Enter your clinic or hospital name"),
  city: required("Enter your city", 80),
  password: newPassword,
});

export type FormValues = Record<string, string>;
export type FormErrors = Record<string, string>;

/** Runs a schema over the form values and returns the first message per field. */
export function validate(schema: z.ZodType, values: FormValues): FormErrors {
  const result = schema.safeParse(values);
  const errors: FormErrors = {};
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

export const PATIENT_UID_PATTERN = /^PT-[A-Z0-9]{6}$/;

/** Patient UID in the form PT-8F3K2A. Call from an event handler, never at module scope. */
export function generatePatientUid(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return `PT-${code}`;
}

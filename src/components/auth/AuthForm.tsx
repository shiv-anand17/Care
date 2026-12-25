import { useState, type FormEvent } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { BadgeCheck, Clock, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { specializations } from "@/data/mock";
import { getSessionUserFn } from "@/lib/auth.server";
import {
  doctorSignupSchema,
  loginSchema,
  patientSignupSchema,
  validate,
  type FormErrors,
  type FormValues,
} from "@/lib/auth-schemas";
import { registerPatient } from "@/lib/patient-store";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { FormField, type FieldConfig } from "./FormField";

export type AuthRole = "patient" | "doctor";
export type AuthMode = "login" | "signup";

const loginFields: FieldConfig[] = [
  { name: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", placeholder: "Your password", autoComplete: "current-password" },
];

const patientSignupFields: FieldConfig[] = [
  { name: "fullName", label: "Full name", type: "text", placeholder: "Aarav Sharma", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210", autoComplete: "tel" },
  { name: "age", label: "Age", type: "number", placeholder: "32", half: true },
  { name: "gender", label: "Gender", type: "select", placeholder: "Select", options: ["Female", "Male", "Other", "Prefer not to say"], half: true },
  { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Repeat your password", autoComplete: "new-password" },
];

const doctorSignupFields: FieldConfig[] = [
  { name: "fullName", label: "Full name", type: "text", placeholder: "Dr. Meera Iyer", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", placeholder: "you@clinic.com", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210", autoComplete: "tel" },
  { name: "specialization", label: "Specialization", type: "select", placeholder: "Select specialization", options: specializations, half: true },
  { name: "registrationNumber", label: "Medical registration number", type: "text", placeholder: "MMC-2015-04821", half: true },
  { name: "clinic", label: "Clinic or hospital name", type: "text", placeholder: "CityCare Clinic", half: true },
  { name: "city", label: "City", type: "text", placeholder: "Pune", half: true },
  { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters", autoComplete: "new-password" },
];

function formFor(role: AuthRole, mode: AuthMode): { fields: FieldConfig[]; schema: z.ZodType } {
  if (mode === "login") return { fields: loginFields, schema: loginSchema };
  return role === "patient"
    ? { fields: patientSignupFields, schema: patientSignupSchema }
    : { fields: doctorSignupFields, schema: doctorSignupSchema };
}

type Success =
  | { kind: "patient"; uid: string }
  | { kind: "doctor" }
  | { kind: "confirm-email"; email: string };

type AuthFormProps = { role: AuthRole; mode: AuthMode };

/** The form for one role and mode. Remount it (with a key) when either changes. */
export function AuthForm({ role, mode }: AuthFormProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const { fields, schema } = formFor(role, mode);
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);
  const needsTerms = role === "patient" && mode === "signup";

  const setValue = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const { [name]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const handleForgotPassword = async () => {
    const email = (values["email"] ?? "").trim();
    if (!email) {
      toast.info("Enter your email address first, then click Forgot password.");
      return;
    }
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("If an account exists for that email, a reset link has been sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not request password reset.");
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const filled: FormValues = {};
    for (const field of fields) filled[field.name] = values[field.name] ?? "";
    if (needsTerms) filled["terms"] = values["terms"] ?? "";

    const found = validate(schema, filled);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: (filled["email"] ?? "").trim(),
          password: filled["password"] ?? "",
        });
        if (error) {
          toast.error(error.message);
          return;
        }

        const sessionUser = await getSessionUserFn();
        if (!sessionUser) {
          await supabase.auth.signOut();
          toast.error("Account profile or role is missing. Contact support.");
          return;
        }

        await router.invalidate();
        if (sessionUser.role !== role && sessionUser.role !== "admin") {
          toast.info(`Signed in as ${sessionUser.role}. Redirecting to your portal.`);
        } else {
          toast.success("Welcome back");
        }

        const target =
          sessionUser.role === "admin"
            ? "/admin"
            : sessionUser.role === "doctor"
              ? "/doctor"
              : "/patient";
        await navigate({ to: target });
        return;
      }

      const email = (filled["email"] ?? "").trim();
      const password = filled["password"] ?? "";
      const metadata =
        role === "patient"
          ? {
              role: "patient",
              full_name: (filled["fullName"] ?? "").trim(),
              phone: (filled["phone"] ?? "").trim(),
              age: (filled["age"] ?? "").trim(),
              gender: (filled["gender"] ?? "").trim(),
            }
          : {
              role: "doctor",
              full_name: (filled["fullName"] ?? "").trim(),
              phone: (filled["phone"] ?? "").trim(),
              specialization: (filled["specialization"] ?? "").trim(),
              registration_number: (filled["registrationNumber"] ?? "").trim(),
              clinic: (filled["clinic"] ?? "").trim(),
              city: (filled["city"] ?? "").trim(),
            };

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: metadata },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (!data.session) {
        setSuccess({ kind: "confirm-email", email });
        return;
      }

      const sessionUser = await getSessionUserFn();
      await router.invalidate();

      if (role === "patient") {
        const uid = sessionUser?.patientProfile?.patientUid ?? "";
        if (uid) {
          registerPatient({
            uid,
            name: sessionUser?.fullName ?? (filled["fullName"] ?? "").trim(),
            email,
            phone: (filled["phone"] ?? "").trim(),
            age: (filled["age"] ?? "").trim(),
            gender: (filled["gender"] ?? "").trim(),
          });
        }
        setSuccess({ kind: "patient", uid: uid || "Check dashboard" });
      } else {
        setSuccess({ kind: "doctor" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  if (success?.kind === "patient") return <PatientSuccess uid={success.uid} />;
  if (success?.kind === "doctor") return <DoctorPending />;
  if (success?.kind === "confirm-email") return <ConfirmEmailPending email={success.email} />;

  const submitLabel = mode === "login" ? "Login" : role === "patient" ? "Create patient account" : "Create doctor account";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <FormField
            key={field.name}
            field={field}
            value={values[field.name] ?? ""}
            error={errors[field.name]}
            onChange={(value) => setValue(field.name, value)}
          />
        ))}
      </div>

      {mode === "login" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void handleForgotPassword()}
            className="text-sm font-medium text-primary transition-colors hover:text-primary-deep hover:underline"
          >
            Forgot password?
          </button>
        </div>
      )}

      {needsTerms && (
        <div className="space-y-1.5">
          <div className="flex items-start gap-3">
            <Checkbox
              id="terms"
              checked={values["terms"] === "true"}
              onCheckedChange={(checked) => setValue("terms", checked === true ? "true" : "")}
              className="mt-0.5"
            />
            <label htmlFor="terms" className="text-sm leading-relaxed text-muted-foreground">
              I agree to the Terms of Use and Privacy Policy
            </label>
          </div>
          {errors["terms"] && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors["terms"]}
            </p>
          )}
        </div>
      )}

      <Button type="submit" size="lg" disabled={loading} className="h-12 w-full text-base">
        {loading && <Loader2 className="size-5 animate-spin" />}
        {loading ? "Please wait…" : submitLabel}
      </Button>
    </form>
  );
}

function PatientSuccess({ uid }: { uid: string }) {
  return (
    <div className="text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
        <BadgeCheck className="size-8" />
      </span>
      <h2 className="mt-5 text-2xl font-semibold">Your account is ready</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This is your Patient UID. Share it with your doctor and confirm with an OTP to open your
        records.
      </p>
      <div className="mt-6 rounded-2xl border border-dashed border-primary/40 bg-secondary p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Patient UID</p>
        <p data-testid="patient-uid" className="mt-2 font-mono text-3xl font-semibold tracking-widest text-primary">
          {uid}
        </p>
        <CopyButton value={uid} label="Copy UID" className="mt-4" />
      </div>
      <Button asChild size="lg" className="mt-6 h-12 w-full text-base">
        <Link to="/patient">Go to my dashboard</Link>
      </Button>
    </div>
  );
}

function DoctorPending() {
  return (
    <div className="text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-warning-soft text-warning">
        <Clock className="size-8" />
      </span>
      <h2 className="mt-5 text-2xl font-semibold">Verification pending</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Thanks for signing up. We're checking your medical registration number. You'll get an
        email once your profile is approved.
      </p>
      <div className="mt-6 rounded-2xl bg-warning-soft p-4 text-left text-sm leading-relaxed text-warning">
        Until you're verified, you can explore the doctor dashboard with sample data.
      </div>
      <Button asChild size="lg" className="mt-6 h-12 w-full text-base">
        <Link to="/doctor">Explore the doctor dashboard</Link>
      </Button>
      <Button asChild variant="ghost" className="mt-2 w-full">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}

function ConfirmEmailPending({ email }: { email: string }) {
  return (
    <div className="text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <MailCheck className="size-8" />
      </span>
      <h2 className="mt-5 text-2xl font-semibold">Confirm your email</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>.
        Confirm your email address, then log in to access your portal.
      </p>
      <Button asChild variant="outline" className="mt-6 w-full">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}

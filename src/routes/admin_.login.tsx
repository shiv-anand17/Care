import { useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, LockKeyhole, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { FormField, type FieldConfig } from "@/components/auth/FormField";
import { Logo } from "@/components/Logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getSessionUserFn } from "@/lib/auth.server";
import { loginSchema, validate, type FormErrors, type FormValues } from "@/lib/auth-schemas";
import { pageMeta } from "@/lib/seo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export const Route = createFileRoute("/admin_/login")({
  beforeLoad: async () => {
    const user = await getSessionUserFn();
    if (user) {
      throw redirect({
        to: user.role === "admin" ? "/admin" : user.role === "doctor" ? "/doctor" : "/patient",
      });
    }
  },
  head: () => ({
    meta: pageMeta("Admin Login — Care", "Sign in to the Care healthcare administration portal."),
  }),
  component: AdminLoginPage,
});

const fields: FieldConfig[] = [
  {
    name: "email",
    label: "Administrator email",
    type: "email",
    placeholder: "admin@care.example",
    autoComplete: "email",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "Enter your password",
    autoComplete: "current-password",
  },
];

function AdminLoginPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setValue = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (authError) setAuthError(null);
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const { [name]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError(null);

    const filled: FormValues = {
      email: values["email"] ?? "",
      password: values["password"] ?? "",
    };
    const found = validate(loginSchema, filled);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: (filled["email"] ?? "").trim(),
        password: filled["password"] ?? "",
      });
      if (error) {
        setAuthError(error.message);
        toast.error(error.message);
        return;
      }

      const sessionUser = await getSessionUserFn();
      if (!sessionUser || sessionUser.role !== "admin") {
        await supabase.auth.signOut().catch(() => undefined);
        const deniedMsg = "Access denied: this portal is restricted to verified Care administrators.";
        setAuthError(deniedMsg);
        toast.error(deniedMsg);
        return;
      }

      await router.invalidate();
      toast.success("Welcome back, Admin");
      await navigate({ to: "/admin" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed.";
      setAuthError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-secondary lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative overflow-hidden bg-brand-gradient px-6 py-8 text-primary-foreground sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:py-12">
        <div className="absolute -right-24 -top-24 size-72 rounded-full bg-primary-foreground/10" />
        <div className="absolute -bottom-28 -left-20 size-80 rounded-full bg-primary-foreground/10" />

        <Link to="/" className="relative inline-flex w-fit" aria-label="Care home">
          <Logo tone="inverted" className="h-9" />
        </Link>

        <div className="relative my-8 hidden max-w-md space-y-4 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1 text-xs font-medium">
            <LockKeyhole className="size-3.5" />
            Protected Administration Portal
          </div>
          <h2 className="text-3xl font-semibold leading-tight">
            Healthcare Governance &amp; Clinical Oversight
          </h2>
          <p className="text-sm leading-relaxed opacity-90">
            Verify practitioner credentials, manage account status, and oversee platform appointments while preserving strict patient record privacy.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm opacity-95">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 shrink-0" />
              Server-verified administrator role authorization
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 shrink-0" />
              Audit-logged verification and account actions
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 shrink-0" />
              No public admin signup or self-elevation
            </li>
          </ul>
        </div>

        <div className="relative mt-4 text-xs opacity-80">
          Care Platform Administration · Restricted Access
        </div>
      </aside>

      <main className="flex items-start justify-center px-4 py-8 sm:px-6 lg:items-center lg:py-12">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>

          <div className="rounded-3xl border border-border bg-card p-6 shadow-lift sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h1 className="text-xl font-semibold">Admin Sign In</h1>
                <p className="text-sm text-muted-foreground">
                  Sign in with an authorized administrator account.
                </p>
              </div>
            </div>

            {authError && (
              <Alert variant="destructive" className="mt-5">
                <AlertCircle className="size-4" />
                <AlertTitle>Sign-in failed</AlertTitle>
                <AlertDescription>{authError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 space-y-4">
              {fields.map((field) => (
                <FormField
                  key={field.name}
                  field={field}
                  value={values[field.name] ?? ""}
                  error={errors[field.name]}
                  onChange={(value) => setValue(field.name, value)}
                />
              ))}

              <Button type="submit" size="lg" disabled={loading} className="mt-2 h-11 w-full text-base">
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Verifying credentials…" : "Sign in to Admin Portal"}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
              Public registration is disabled for administrator accounts. Patients and doctors should sign in via the{" "}
              <Link to="/auth" search={{ role: "patient", mode: "login" }} className="font-medium text-primary hover:underline">
                standard portal login
              </Link>
              .
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

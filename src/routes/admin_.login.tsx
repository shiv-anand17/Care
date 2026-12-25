import { useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { FormField, type FieldConfig } from "@/components/auth/FormField";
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
    meta: pageMeta("Admin Login — Care", "Sign in to the Care administrator portal."),
  }),
  component: AdminLoginPage,
});

const fields: FieldConfig[] = [
  { name: "email", label: "Admin email", type: "email", placeholder: "admin@care.example", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", placeholder: "Your password", autoComplete: "current-password" },
];

function AdminLoginPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  const setValue = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const { [name]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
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
        toast.error(error.message);
        return;
      }

      const sessionUser = await getSessionUserFn();
      if (!sessionUser || sessionUser.role !== "admin") {
        await supabase.auth.signOut();
        toast.error("Access denied: this login is for Care administrators only.");
        return;
      }

      await router.invalidate();
      toast.success("Welcome back, Admin");
      await navigate({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-secondary lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <AuthPanel />

      <main className="flex items-start justify-center px-4 py-8 sm:px-6 lg:items-center lg:py-12">
        <div className="w-full max-w-xl">
          <Link
            to="/"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>

          <div className="rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Admin Login</h2>
                <p className="text-sm text-muted-foreground">
                  Authorized Care administrators only. Public registration is disabled.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 space-y-5">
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

              <Button type="submit" size="lg" disabled={loading} className="h-12 w-full text-base">
                {loading && <Loader2 className="size-5 animate-spin" />}
                {loading ? "Signing in…" : "Sign in to Admin Portal"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

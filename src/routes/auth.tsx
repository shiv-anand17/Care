import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Stethoscope, UserRound } from "lucide-react";
import { AuthForm, type AuthMode, type AuthRole } from "@/components/auth/AuthForm";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

type AuthSearch = { role?: AuthRole; mode?: AuthMode };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const result: AuthSearch = {};
    const role = search["role"];
    const mode = search["mode"];
    if (role === "patient" || role === "doctor") result.role = role;
    if (mode === "login" || mode === "signup") result.mode = mode;
    return result;
  },
  head: () => ({
    meta: pageMeta(
      "Login or sign up — Care",
      "Log in or create your Care account as a patient or a doctor.",
    ),
  }),
  component: AuthPage,
});

const roles = [
  { value: "patient", label: "Patient", icon: UserRound },
  { value: "doctor", label: "Doctor", icon: Stethoscope },
] as const;

function AuthPage() {
  const { role = "patient", mode = "login" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const update = (next: AuthSearch) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...next }), replace: true });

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
            <div
              role="group"
              aria-label="I am a"
              className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1"
            >
              {roles.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={role === value}
                  onClick={() => update({ role: value })}
                  className={cn(
                    "flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all",
                    role === value
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>

            <Tabs
              value={mode}
              onValueChange={(value) => update({ mode: value === "signup" ? "signup" : "login" })}
              className="mt-5"
            >
              <TabsList className="grid h-11 w-full grid-cols-2">
                <TabsTrigger value="login" className="h-9">Login</TabsTrigger>
                <TabsTrigger value="signup" className="h-9">Sign up</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="mt-6">
              <h2 className="text-xl font-semibold">
                {mode === "login" ? (role === "patient" ? "Patient Login" : "Doctor Login") : role === "patient" ? "Create your patient account" : "Join as a doctor"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "login"
                  ? `Welcome back. Log in to your ${role} account.`
                  : role === "patient"
                    ? "You'll get your Patient UID right after signing up."
                    : "We verify every doctor before they can open patient records."}
              </p>
            </div>

            <div className="mt-6">
              <AuthForm key={`${role}-${mode}`} role={role} mode={mode} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

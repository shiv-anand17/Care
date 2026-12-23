import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Stethoscope, UserRound, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "./SectionHeading";

type Role = "patient" | "doctor";

type Portal = {
  role: Role;
  icon: LucideIcon;
  title: string;
  text: string;
  points: string[];
  loginLabel: string;
  registerLabel: string;
};

/** One entry per portal. Add the next portal here when it is ready. */
const portals: Portal[] = [
  {
    role: "patient",
    icon: UserRound,
    title: "Patients",
    text: "Keep your records, book visits and decide who sees what.",
    points: ["Your own Patient UID", "Records and prescriptions in one place", "You approve every access"],
    loginLabel: "Patient Login",
    registerLabel: "Create a patient account",
  },
  {
    role: "doctor",
    icon: Stethoscope,
    title: "Doctors",
    text: "See the history a patient shares with you and write digital prescriptions.",
    points: ["Verified doctor profile", "Open records with patient consent", "Appointments and prescriptions"],
    loginLabel: "Doctor Login",
    registerLabel: "Register as a doctor",
  },
];

/** Separate login and registration options for each kind of user. */
export function Portals() {
  return (
    <section id="login" className="scroll-mt-20 bg-secondary py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Login or register"
          title="Choose how you use Care"
          description="Patients and doctors each have their own login and their own space."
        />
        <div className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
          {portals.map(({ role, icon: Icon, title, text, points, loginLabel, registerLabel }) => (
            <article
              key={role}
              className="flex flex-col rounded-3xl border border-border bg-card p-7 shadow-soft transition-shadow duration-300 hover:shadow-lift"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-6" />
              </span>
              <h3 className="mt-5 text-xl font-semibold text-primary">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <ul className="mt-4 flex-1 space-y-3">
                {points.map((point) => (
                  <li key={point} className="flex gap-3 text-sm leading-relaxed">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-7 grid gap-3">
                <Button asChild size="lg" className="h-11 w-full">
                  <Link to="/auth" search={{ role, mode: "login" }}>
                    {loginLabel} <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-11 w-full">
                  <Link to="/auth" search={{ role, mode: "signup" }}>
                    {registerLabel}
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

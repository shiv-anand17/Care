import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Globe, Stethoscope, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "./SectionHeading";

export function Sides() {
  return (
    <section id="for-doctors" className="scroll-mt-20 bg-secondary py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Three sides, one record"
          title="Built for patients, doctors and the care between them"
          description="Each side has a simple job. Together they keep the full history in one place."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <SideCard
            icon={<UserRound className="size-6" />}
            title="Patient"
            points={[
              "Owns the record and the UID",
              "Finds doctors and books visits",
              "Approves each access with an OTP",
            ]}
          >
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth" search={{ role: "patient", mode: "signup" }}>
                Join as a patient <ArrowRight className="size-4" />
              </Link>
            </Button>
          </SideCard>
          <SideCard
            highlighted
            icon={<Stethoscope className="size-6" />}
            title="Doctor"
            points={[
              "Opens a patient's history with UID + OTP",
              "Sees past prescriptions before deciding",
              "Writes a digital prescription in a minute",
            ]}
          >
            <Button asChild variant="secondary" className="w-full">
              <Link to="/auth" search={{ role: "doctor", mode: "signup" }}>
                Join as a doctor <ArrowRight className="size-4" />
              </Link>
            </Button>
          </SideCard>
          <SideCard
            icon={<Globe className="size-6" />}
            title="Platform"
            points={[
              "Stores records safely in one place",
              "Checks consent before every access",
              "Keeps a log of who saw what",
            ]}
          >
            <Button asChild variant="outline" className="w-full">
              <a href="#privacy">
                How we protect records <ArrowRight className="size-4" />
              </a>
            </Button>
          </SideCard>
        </div>
      </div>
    </section>
  );
}

type SideCardProps = {
  icon: React.ReactNode;
  title: string;
  points: string[];
  highlighted?: boolean;
  children: React.ReactNode;
};

function SideCard({ icon, title, points, highlighted = false, children }: SideCardProps) {
  return (
    <article
      className={
        highlighted
          ? "flex flex-col rounded-3xl bg-brand-gradient p-7 text-primary-foreground shadow-lift"
          : "flex flex-col rounded-3xl border border-border bg-card p-7 shadow-soft"
      }
    >
      <span
        className={
          highlighted
            ? "flex size-12 items-center justify-center rounded-xl bg-primary-foreground/15"
            : "flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground"
        }
      >
        {icon}
      </span>
      <h3 className="mt-5 text-xl font-semibold">{title}</h3>
      <ul className="mt-4 flex-1 space-y-3">
        {points.map((point) => (
          <li key={point} className="flex gap-3 text-sm leading-relaxed">
            <Check className={highlighted ? "mt-0.5 size-4 shrink-0" : "mt-0.5 size-4 shrink-0 text-primary"} />
            <span className={highlighted ? "opacity-95" : "text-muted-foreground"}>{point}</span>
          </li>
        ))}
      </ul>
      <div className="mt-7">{children}</div>
    </article>
  );
}

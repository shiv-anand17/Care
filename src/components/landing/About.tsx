import { Check, Stethoscope, UserRound } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const groups = [
  {
    icon: UserRound,
    title: "For patients",
    points: [
      "All your records in one locker",
      "A plain-language summary you control",
      "Share with a doctor for a limited time",
    ],
  },
  {
    icon: Stethoscope,
    title: "For doctors",
    points: [
      "Organized records you were given consent to see",
      "Appointment and consultation tools",
      "A verified professional profile",
    ],
  },
];

/** Introduces Care and who it is for. */
export function About() {
  return (
    <section id="about" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="About Care"
          title="A calm, private health locker built around you"
          description="Care helps people keep their medical history organized and share it safely with the doctors they choose — so nobody has to carry a folder of paper reports again."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {groups.map(({ icon: Icon, title, points }, index) => (
            <article
              key={title}
              className={
                index === 1
                  ? "rounded-3xl bg-accent p-7"
                  : "rounded-3xl border border-border bg-card p-7 shadow-soft"
              }
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-6" />
              </span>
              <h3 className="mt-5 text-xl font-semibold text-primary">{title}</h3>
              <ul className="mt-4 space-y-3">
                {points.map((point) => (
                  <li key={point} className="flex gap-3 text-sm leading-relaxed text-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

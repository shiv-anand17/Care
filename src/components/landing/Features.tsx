import { CalendarCheck, FolderLock, Search, Share2, ShieldCheck, Sparkles } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const features = [
  {
    icon: FolderLock,
    title: "Digital Medical Locker",
    text: "Prescriptions, scans and reports in one private place.",
  },
  {
    icon: Sparkles,
    title: "AI Health Summary",
    text: "Understand your records in plain language. You review and confirm every line.",
  },
  {
    icon: Search,
    title: "Find Your Doctor",
    text: "Get optional suggestions, or search for the doctor you already know.",
  },
  {
    icon: Share2,
    title: "Consent-Based Sharing",
    text: "Share only what you choose, with an expiry. Revoke access any time.",
  },
  {
    icon: CalendarCheck,
    title: "Appointments",
    text: "Pick a free slot and book in a few taps.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy First",
    text: "Private storage and an activity log. No access without your consent.",
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title="Everything your health records need, in one place"
          description="Care replaces the folder of paper reports with a locker that travels with you."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="group rounded-2xl border border-border bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-6" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

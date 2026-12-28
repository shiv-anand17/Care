import { Sparkles, Stethoscope, Upload, UserPlus } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const steps = [
  {
    icon: UserPlus,
    title: "Create your account",
    text: "Sign up as a patient or a doctor. Patients get a personal Patient UID.",
  },
  {
    icon: Upload,
    title: "Upload your records",
    text: "Add reports, scans and prescriptions to your medical locker.",
  },
  {
    icon: Sparkles,
    title: "Review your summary",
    text: "Check and confirm the health summary Care organises from your records.",
  },
  {
    icon: Stethoscope,
    title: "Connect with a doctor",
    text: "Find a doctor, book a slot and share your records with consent.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-secondary py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="Four steps from sign-up to connected care"
          description="It takes a couple of minutes to set up, and it works at every visit after that."
        />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="relative rounded-2xl border border-border bg-card p-6 shadow-soft transition-shadow duration-300 hover:shadow-lift"
            >
              <span className="font-display text-4xl font-bold text-primary">0{index + 1}</span>
              <span className="absolute right-6 top-6 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold leading-snug">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

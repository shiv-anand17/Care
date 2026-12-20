import { FilePlus2, KeyRound, Search, UserPlus } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const steps = [
  {
    icon: UserPlus,
    title: "Sign up and get your UID",
    text: "Create your account and receive a personal Patient UID, like PT-8F3K2A.",
  },
  {
    icon: Search,
    title: "Find a doctor or book a slot",
    text: "Search nearby doctors and OPDs, then book the time that suits you.",
  },
  {
    icon: KeyRound,
    title: "Share UID + OTP with your doctor",
    text: "At the clinic, tell your doctor your UID and confirm access with a one-time code.",
  },
  {
    icon: FilePlus2,
    title: "Doctor adds prescription and it is saved forever",
    text: "The prescription lands in your record straight away. No slip to carry or lose.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-secondary py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="Four steps from sign-up to paperless care"
          description="It takes a couple of minutes to set up, and it works at every visit after that."
        />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="relative rounded-2xl border border-border bg-card p-6 shadow-soft transition-shadow duration-300 hover:shadow-lift"
            >
              <span className="font-display text-4xl font-bold text-accent">0{index + 1}</span>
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

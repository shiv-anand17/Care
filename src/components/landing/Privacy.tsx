import { ClipboardList, KeyRound, Lock, Timer, UserCheck } from "lucide-react";

const points = [
  {
    icon: UserCheck,
    title: "Patient-controlled access",
    text: "Your records stay closed until you decide to open them for a doctor.",
  },
  {
    icon: KeyRound,
    title: "OTP consent",
    text: "Every access request needs a one-time code that only you receive.",
  },
  {
    icon: Timer,
    title: "Time-limited access",
    text: "Access ends on its own after the visit. You can also end it sooner.",
  },
  {
    icon: ClipboardList,
    title: "Access log",
    text: "See who opened your records and when, in one clear list.",
  },
];

export function Privacy() {
  return (
    <section id="privacy" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-primary-foreground shadow-lift">
            <Lock className="size-7" />
          </span>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-primary">
            Privacy and security
          </p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">
            Your records open only when you say so
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Care is built around consent. A doctor needs your UID and your OTP to see
            anything, and you can always check who looked. This preview uses sample data only.
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {points.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="rounded-2xl border border-border bg-card p-5 shadow-soft transition-colors duration-300 hover:border-primary/30"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-primary">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { BellRing, CalendarCheck, FileHeart, History, KeyRound, MapPin } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const features = [
  {
    icon: FileHeart,
    title: "Digital Health Records",
    text: "Every visit, diagnosis and prescription in one tidy timeline you can open anywhere.",
  },
  {
    icon: MapPin,
    title: "Find Nearby Doctors and OPDs",
    text: "See clinics and hospital OPDs around you, sorted by distance and next free slot.",
  },
  {
    icon: CalendarCheck,
    title: "Easy Appointment Booking",
    text: "Pick a doctor, choose a time and you're booked. No phone calls, no queues.",
  },
  {
    icon: BellRing,
    title: "Medicine Reminders",
    text: "Reminders are set from your prescription, so you never miss a dose.",
  },
  {
    icon: KeyRound,
    title: "Secure UID + OTP Consent Sharing",
    text: "A doctor sees your records only after you share your UID and confirm with an OTP.",
  },
  {
    icon: History,
    title: "Prescription History",
    text: "Look back at what was prescribed, by whom and when — years later, still there.",
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title="Everything your health needs, in one place"
          description="MediSphere replaces the folder of paper slips with a record that travels with you."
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

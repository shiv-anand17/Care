import { Link } from "@tanstack/react-router";
import { CalendarCheck, Pill, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-secondary to-background">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-accent bg-background px-3 py-1 text-xs font-medium text-secondary-foreground shadow-soft">
            <ShieldCheck className="size-3.5" />
            Patients and doctors, one secure record
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.1] text-foreground sm:text-5xl lg:text-6xl">
            Your health records, <span className="text-primary">always with you</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Find nearby doctors faster, book a slot in seconds, and keep every prescription in one
            place — so you never have to carry a paper slip to the clinic again.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-base shadow-lift">
              <Link to="/auth" search={{ role: "patient", mode: "signup" }}>
                <UserRound className="size-5" />
                I'm a Patient
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <Link to="/auth" search={{ role: "doctor", mode: "signup" }}>
                <Stethoscope className="size-5" />
                I'm a Doctor
              </Link>
            </Button>
          </div>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}

/** A mock of the patient dashboard, drawn in code. */
function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-accent/60 blur-2xl" />
      <div className="relative rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Good morning</p>
            <p className="font-display text-lg font-semibold">Aarav Sharma</p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
            AS
          </span>
        </div>

        <div className="mt-5 rounded-2xl bg-brand-gradient p-5 text-primary-foreground">
          <p className="text-xs opacity-80">Your Patient UID</p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-widest">PT-8F3K2A</p>
          <p className="mt-3 text-xs opacity-80">Share with your doctor, confirm with OTP</p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border p-4">
            <CalendarCheck className="size-5 text-primary" />
            <p className="mt-3 text-sm font-medium">Dr. Meera Iyer</p>
            <p className="text-xs text-muted-foreground">22 Dec · 10:30 AM</p>
          </div>
          <div className="rounded-2xl border border-border p-4">
            <Pill className="size-5 text-primary" />
            <p className="mt-3 text-sm font-medium">Paracetamol 650</p>
            <p className="text-xs text-muted-foreground">Next dose · 2:00 PM</p>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-2 flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-lift sm:-left-6">
        <span className="flex size-9 items-center justify-center rounded-full bg-success-soft text-success">
          <ShieldCheck className="size-5" />
        </span>
        <div>
          <p className="text-sm font-medium">OTP verified</p>
          <p className="text-xs text-muted-foreground">Access for 30 minutes</p>
        </div>
      </div>
    </div>
  );
}

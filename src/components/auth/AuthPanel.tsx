import { Link } from "@tanstack/react-router";
import { Activity, FileHeart, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import { Logo } from "@/components/Logo";

/** Teal side panel of the login page: logo, tagline and an illustration drawn in code. */
export function AuthPanel() {
  return (
    <aside className="relative overflow-hidden bg-brand-gradient px-6 py-8 text-primary-foreground sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:py-12">
      <div className="absolute -right-24 -top-24 size-72 rounded-full bg-primary-foreground/10" />
      <div className="absolute -bottom-28 -left-20 size-80 rounded-full bg-primary-foreground/10" />

      <Link to="/" className="relative inline-flex" aria-label="Care home">
        <Logo tone="inverted" className="h-9" />
      </Link>

      <div className="relative mx-auto mt-10 hidden w-full max-w-sm lg:block" aria-hidden="true">
        <div className="relative mx-auto flex size-64 items-center justify-center rounded-full border border-primary-foreground/25 bg-primary-foreground/10">
          <div className="flex size-44 items-center justify-center rounded-full bg-primary-foreground/15">
            <HeartPulse className="size-20" strokeWidth={1.5} />
          </div>
          <span className="absolute -left-4 top-8 flex size-14 items-center justify-center rounded-2xl bg-primary-foreground text-primary shadow-lift">
            <Stethoscope className="size-7" />
          </span>
          <span className="absolute -right-3 top-20 flex size-14 items-center justify-center rounded-2xl bg-primary-foreground text-primary shadow-lift">
            <FileHeart className="size-7" />
          </span>
          <span className="absolute bottom-2 left-6 flex size-12 items-center justify-center rounded-2xl bg-primary-foreground text-primary shadow-lift">
            <ShieldCheck className="size-6" />
          </span>
        </div>
        <div className="mx-auto mt-8 flex w-fit items-center gap-3 rounded-2xl bg-primary-foreground px-4 py-3 text-foreground shadow-lift">
          <Activity className="size-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Patient UID</p>
            <p className="font-mono text-sm font-semibold tracking-widest">PT-8F3K2A</p>
          </div>
        </div>
      </div>

      <div className="relative mt-6 lg:mt-10">
        <h1 className="text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
          Your Health. Your Records. Your Care.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed opacity-90 sm:text-base">
          One secure place for your medical history, shared only with the doctors you choose.
        </p>
      </div>
    </aside>
  );
}

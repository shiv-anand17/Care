import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function CtaBanner() {
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-gradient px-6 py-12 text-center text-primary-foreground shadow-lift sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-16 size-56 rounded-full bg-primary-foreground/10" />
          <div className="absolute -bottom-20 -left-10 size-64 rounded-full bg-primary-foreground/10" />
          <div className="relative">
            <h2 className="text-3xl font-semibold sm:text-4xl">Start your health locker today</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed opacity-90">
              Create your account, get your Patient UID and walk into your next appointment
              with your full history ready.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 bg-primary-foreground px-6 text-base text-primary hover:bg-primary-foreground/90"
              >
                <Link to="/auth" search={{ role: "patient", mode: "signup" }}>
                  Get Started
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="h-12 bg-primary-foreground px-6 text-base text-primary hover:bg-primary-foreground/90"
              >
                <Link to="/auth" search={{ role: "doctor", mode: "signup" }}>
                  Register as a Doctor
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

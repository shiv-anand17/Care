import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { Logo } from "@/components/Logo";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-primary";

export function Footer() {
  return (
    <footer id="contact" className="scroll-mt-20 border-t border-border bg-secondary">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Patients and doctors connected, with every medical record in one place.
          </p>
        </div>
        <FooterColumn title="Product">
          <a href="#features" className={linkClass}>Features</a>
          <a href="#how-it-works" className={linkClass}>How it works</a>
          <a href="#privacy" className={linkClass}>Privacy and security</a>
        </FooterColumn>
        <FooterColumn title="Get started">
          <Link to="/auth" search={{ role: "patient", mode: "signup" }} className={linkClass}>
            Sign up as a patient
          </Link>
          <Link to="/auth" search={{ role: "doctor", mode: "signup" }} className={linkClass}>
            Join as a doctor
          </Link>
          <Link to="/auth" search={{ mode: "login" }} className={linkClass}>
            Login
          </Link>
        </FooterColumn>
        <FooterColumn title="Contact">
          <a href="mailto:hello@medisphere.example" className={`${linkClass} inline-flex items-center gap-2`}>
            <Mail className="size-4" />
            hello@medisphere.example
          </a>
          <a href="#for-doctors" className={linkClass}>For Doctors</a>
        </FooterColumn>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          © 2026 MediSphere. Demo preview with sample data.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="mt-4 flex flex-col items-start gap-3">{children}</div>
    </div>
  );
}

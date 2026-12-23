import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { Logo } from "@/components/Logo";
import { brand } from "@/lib/brand";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-primary";

export function Footer() {
  return (
    <footer id="contact" className="scroll-mt-20 border-t border-border bg-secondary">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            {brand.tagline}
          </p>
        </div>
        <FooterColumn title="Explore">
          <a href="#about" className={linkClass}>About Care</a>
          <a href="#features" className={linkClass}>Features</a>
          <a href="#how-it-works" className={linkClass}>How it works</a>
          <a href="#privacy" className={linkClass}>Privacy and security</a>
        </FooterColumn>
        <FooterColumn title="Patients">
          <Link to="/auth" search={{ role: "patient", mode: "login" }} className={linkClass}>
            Patient Login
          </Link>
          <Link to="/auth" search={{ role: "patient", mode: "signup" }} className={linkClass}>
            Create a patient account
          </Link>
        </FooterColumn>
        <FooterColumn title="Doctors">
          <Link to="/auth" search={{ role: "doctor", mode: "login" }} className={linkClass}>
            Doctor Login
          </Link>
          <Link to="/auth" search={{ role: "doctor", mode: "signup" }} className={linkClass}>
            Register as a doctor
          </Link>
        </FooterColumn>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 {brand.name}. Demo preview with sample data.</p>
          <a href={`mailto:${brand.contactEmail}`} className="inline-flex items-center gap-2 transition-colors hover:text-primary">
            <Mail className="size-3.5" />
            {brand.contactEmail}
          </a>
        </div>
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

import { cn } from "@/lib/utils";

type LogoProps = { className?: string; tone?: "default" | "inverted" };

/** MediSphere brand mark and wordmark. */
export function Logo({ className, tone = "default" }: LogoProps) {
  const inverted = tone === "inverted";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true">
        <rect
          width="64"
          height="64"
          rx="16"
          className={inverted ? "fill-primary-foreground" : "fill-primary"}
        />
        <circle
          cx="32"
          cy="32"
          r="19"
          fill="none"
          strokeWidth="3"
          className={inverted ? "stroke-primary-glow" : "stroke-primary-glow"}
        />
        <path
          d="M32 21v22M21 32h22"
          strokeWidth="6"
          strokeLinecap="round"
          className={inverted ? "stroke-primary" : "stroke-primary-foreground"}
        />
      </svg>
      <span
        className={cn(
          "font-display text-xl font-semibold tracking-tight",
          inverted ? "text-primary-foreground" : "text-foreground",
        )}
      >
        Medi<span className={inverted ? "opacity-80" : "text-primary"}>Sphere</span>
      </span>
    </span>
  );
}

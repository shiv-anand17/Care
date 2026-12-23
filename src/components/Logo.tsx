import logo from "@/assets/care-logo-cropped.png";
import logoLight from "@/assets/care-logo-cropped.png";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

type LogoProps = { className?: string; tone?: "default" | "inverted" };

/** The Care wordmark. Use tone="inverted" on dark green backgrounds. */
export function Logo({ className, tone = "default" }: LogoProps) {
  return (
    <img
      src={tone === "inverted" ? logoLight : logo}
      alt={brand.name}
      width={600}
      height={190}
      className={cn("h-8 w-auto shrink-0", className)}
    />
  );
}

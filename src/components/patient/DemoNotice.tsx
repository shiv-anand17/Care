import type { ReactNode } from "react";
import { Info } from "lucide-react";

/** A soft amber note used wherever the portal shows demo-only behaviour. */
export function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="mb-5 flex gap-3 rounded-2xl bg-warning-soft p-4 text-sm leading-relaxed text-warning">
      <Info className="mt-0.5 size-5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

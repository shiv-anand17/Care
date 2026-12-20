import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { initialAccessLog } from "@/data/mock";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/access-log")({
  head: () => ({
    meta: pageMeta("Access log — MediSphere", "See which doctors opened your records, and when."),
  }),
  component: AccessLogPage,
});

function AccessLogPage() {
  const [entries, setEntries] = useState(initialAccessLog);

  const revoke = (id: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status: "revoked" } : e)));
    toast.success("Access ended");
  };

  return (
    <>
      <PageHeader title="Access Log" description="Every time a doctor opened your records with your OTP." />
      <div className="mb-5 flex gap-3 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p>Access ends by itself after the time shown. You can end an active one right away.</p>
      </div>
      <ul className="space-y-3">
        {entries.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">{entry.doctor}</h2>
                <p className="truncate text-sm text-muted-foreground">{entry.clinic}</p>
              </div>
              <StatusBadge tone={entry.status === "active" ? "green" : entry.status === "expired" ? "gray" : "amber"}>
                {entry.status === "active" ? "Active" : entry.status === "expired" ? "Expired" : "Ended by you"}
              </StatusBadge>
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {entry.grantedAt} · for {entry.duration}
              </p>
              {entry.status === "active" && (
                <Button variant="outline" size="sm" onClick={() => revoke(entry.id)}>
                  End access now
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

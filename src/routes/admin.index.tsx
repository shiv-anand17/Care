import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import type { AdminDoctorItem } from "@/lib/phase4-mappers";
import { getAdminDoctorsFn, setDoctorVerificationFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: pageMeta("Admin dashboard — Care", "Review doctor registrations and manage verification status."),
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const [doctors, setDoctors] = useState<AdminDoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await getAdminDoctorsFn();
      setDoctors(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleVerify = async (doc: AdminDoctorItem, verified: boolean) => {
    setUpdatingId(doc.userId);
    try {
      const res = await setDoctorVerificationFn({ data: { doctorUserId: doc.userId, verified } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update verification status.");
        return;
      }
      toast.success(verified ? `${doc.fullName} verified` : `Verification revoked for ${doc.fullName}`);
      await load();
    } finally {
      setUpdatingId(null);
    }
  };

  const pending = doctors.filter((d) => !d.verified);
  const verified = doctors.filter((d) => d.verified);

  return (
    <>
      <PageHeader
        title="Admin Portal"
        description="Review doctor medical registrations and manage verification."
        action={<StatusBadge tone="green">Admin verified</StatusBadge>}
      />

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading doctor registrations…
          </div>
        </Panel>
      ) : (
        <div className="space-y-6">
          <Panel title={`Pending verification (${pending.length})`}>
            {pending.length === 0 ? (
              <p className="text-sm text-muted-foreground">No doctor registrations awaiting verification.</p>
            ) : (
              <ul className="space-y-3">
                {pending.map((doc) => (
                  <li key={doc.userId} className="rounded-xl border border-border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold">{doc.fullName}</h3>
                          <StatusBadge tone="amber">Pending</StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {doc.specialization} · Reg. {doc.registrationNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.clinicName}, {doc.city} · {doc.email}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={updatingId === doc.userId}
                        onClick={() => void toggleVerify(doc, true)}
                      >
                        <BadgeCheck className="size-4" />
                        {updatingId === doc.userId ? "Updating…" : "Approve & verify"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={`Verified doctors (${verified.length})`}>
            {verified.length === 0 ? (
              <p className="text-sm text-muted-foreground">No verified doctors yet.</p>
            ) : (
              <ul className="space-y-3">
                {verified.map((doc) => (
                  <li key={doc.userId} className="rounded-xl border border-border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold">{doc.fullName}</h3>
                          <StatusBadge tone="green">Verified</StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {doc.specialization} · Reg. {doc.registrationNumber}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.clinicName}, {doc.city} · {doc.email}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updatingId === doc.userId}
                        onClick={() => void toggleVerify(doc, false)}
                      >
                        <ShieldAlert className="size-4" />
                        {updatingId === doc.userId ? "Updating…" : "Revoke verification"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, BadgeCheck, Building2, Loader2, Mail, Phone, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AdminDoctorItem } from "@/lib/phase4-mappers";
import { getAdminDoctorsFn, setDoctorVerificationFn } from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/doctors")({
  head: () => ({
    meta: pageMeta("Doctor management — Care Admin", "Review practitioner credentials and manage doctor verification status."),
  }),
  component: AdminDoctorsPage,
});

function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<AdminDoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified">("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<AdminDoctorItem | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const rows = await getAdminDoctorsFn();
      setDoctors(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load doctor profiles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateVerification = async (doc: AdminDoctorItem, verified: boolean) => {
    setUpdatingId(doc.userId);
    try {
      const res = await setDoctorVerificationFn({ data: { doctorUserId: doc.userId, verified } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update verification status.");
        return;
      }
      toast.success(verified ? `${doc.fullName} approved & verified` : `Verification revoked for ${doc.fullName}`);
      setConfirmRevoke(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update verification status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = doctors.filter((d) => !d.verified).length;
  const verifiedCount = doctors.filter((d) => d.verified).length;

  const term = query.trim().toLowerCase();
  const filtered = doctors.filter((doc) => {
    if (statusFilter === "pending" && doc.verified) return false;
    if (statusFilter === "verified" && !doc.verified) return false;
    if (
      term &&
      !`${doc.fullName} ${doc.specialization} ${doc.registrationNumber} ${doc.clinicName} ${doc.city} ${doc.email}`
        .toLowerCase()
        .includes(term)
    ) {
      return false;
    }
    return true;
  });

  return (
    <>
      <PageHeader
        title="Doctor Management"
        description="Review registered doctors, inspect medical registration credentials, and approve or revoke directory verification."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="amber">{pendingCount} pending</StatusBadge>
            <StatusBadge tone="green">{verifiedCount} verified</StatusBadge>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <Input
          type="search"
          aria-label="Search doctors"
          placeholder="Search by doctor name, specialization, registration no., clinic, or city"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 bg-card"
        />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger aria-label="Filter by verification status" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All doctors ({doctors.length})</SelectItem>
            <SelectItem value="pending">Pending ({pendingCount})</SelectItem>
            <SelectItem value="verified">Verified ({verifiedCount})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading registered doctors…
          </div>
        </Panel>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load doctors</AlertTitle>
          <AlertDescription className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="size-4" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : filtered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No doctor accounts match your current filters.</p>
        </Panel>
      ) : (
        <ul className="space-y-3">
          {filtered.map((doc) => {
            const busy = updatingId === doc.userId;
            return (
              <li key={doc.userId} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{doc.fullName}</h2>
                      <StatusBadge tone={doc.verified ? "green" : "amber"}>
                        {doc.verified ? "Verified" : "Pending verification"}
                      </StatusBadge>
                    </div>
                    <p className="text-sm font-medium text-foreground/90">
                      {doc.specialization} · Reg. <span className="font-mono">{doc.registrationNumber}</span>
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="size-3.5 text-primary" />
                        {doc.clinicName}, {doc.city}
                      </span>
                      {doc.email && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="size-3.5 text-primary" />
                          {doc.email}
                        </span>
                      )}
                      {doc.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="size-3.5 text-primary" />
                          {doc.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {doc.verified ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => setConfirmRevoke(doc)}
                      >
                        <ShieldAlert className="size-4" />
                        {busy ? "Updating…" : "Revoke verification"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void updateVerification(doc, true)}
                      >
                        <BadgeCheck className="size-4" />
                        {busy ? "Approving…" : "Approve & verify"}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={confirmRevoke !== null} onOpenChange={(open) => !open && setConfirmRevoke(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke doctor verification?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmRevoke?.fullName} will be removed from the verified patient doctor directory and restricted from verified-only doctor workflows until re-verified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingId !== null}>Keep verified</AlertDialogCancel>
            <AlertDialogAction
              disabled={updatingId !== null}
              onClick={() => confirmRevoke && void updateVerification(confirmRevoke, false)}
            >
              {updatingId !== null ? "Revoking…" : "Revoke verification"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Loader2, RefreshCw, ShieldAlert, UserCheck } from "lucide-react";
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
import type { AdminUserItem } from "@/lib/phase5-mappers";
import { getAdminUsersFn, setUserActiveStatusFn } from "@/lib/phase5.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: pageMeta("User management — Care Admin", "View registered accounts and manage account activation status."),
  }),
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<"all" | "patient" | "doctor" | "admin">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [query, setQuery] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<{ user: AdminUserItem; nextActive: boolean } | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await getAdminUsersFn();
      setCurrentAdminId(res.currentAdminId);
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load registered accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmStatusChange = async () => {
    if (!confirmTarget) return;
    setUpdating(true);
    try {
      const res = await setUserActiveStatusFn({
        data: { targetUserId: confirmTarget.user.id, isActive: confirmTarget.nextActive },
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update account status.");
        return;
      }
      toast.success(
        confirmTarget.nextActive
          ? `${confirmTarget.user.fullName} reactivated`
          : `${confirmTarget.user.fullName} suspended`,
      );
      setConfirmTarget(null);
      await load();
    } finally {
      setUpdating(false);
    }
  };

  const term = query.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (statusFilter === "active" && !u.isActive) return false;
    if (statusFilter === "suspended" && u.isActive) return false;
    if (term && !`${u.fullName} ${u.email} ${u.patientUid ?? ""} ${u.registrationNumber ?? ""}`.toLowerCase().includes(term)) {
      return false;
    }
    return true;
  });

  return (
    <>
      <PageHeader
        title="User Management"
        description="Review registered patients and doctors, and suspend or reactivate accounts."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_160px]">
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search by name, email, UID or reg. no."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 bg-card"
        />
        <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as typeof roleFilter)}>
          <SelectTrigger aria-label="Filter by role" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="patient">Patients</SelectItem>
            <SelectItem value="doctor">Doctors</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger aria-label="Filter by status" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading accounts…
          </div>
        </Panel>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load users</AlertTitle>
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
          <p className="text-sm text-muted-foreground">No accounts match your current filters.</p>
        </Panel>
      ) : (
        <ul className="space-y-3">
          {filtered.map((u) => {
            const isSelf = u.id === currentAdminId;
            return (
              <li key={u.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold">{u.fullName}</h2>
                      <StatusBadge tone="teal">{u.role}</StatusBadge>
                      <StatusBadge tone={u.isActive ? "green" : "amber"}>
                        {u.isActive ? "Active" : "Suspended"}
                      </StatusBadge>
                      {u.role === "doctor" && (
                        <StatusBadge tone={u.verified ? "green" : "gray"}>
                          {u.verified ? "Verified" : "Pending verification"}
                        </StatusBadge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ""}
                      {u.patientUid ? ` · UID ${u.patientUid}` : ""}
                      {u.specialization ? ` · ${u.specialization}` : ""}
                      {u.registrationNumber ? ` · Reg. ${u.registrationNumber}` : ""}
                    </p>
                  </div>
                  {!isSelf && (
                    <Button
                      variant={u.isActive ? "outline" : "default"}
                      size="sm"
                      onClick={() => setConfirmTarget({ user: u, nextActive: !u.isActive })}
                    >
                      {u.isActive ? (
                        <>
                          <ShieldAlert className="size-4" />
                          Suspend
                        </>
                      ) : (
                        <>
                          <UserCheck className="size-4" />
                          Reactivate
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={confirmTarget !== null} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmTarget?.nextActive ? "Reactivate this account?" : "Suspend this account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.nextActive
                ? `${confirmTarget.user.fullName} will regain access to their Care portal.`
                : `${confirmTarget?.user.fullName} will be blocked from signing in or using protected Care features until reactivated.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updating}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={updating} onClick={() => void confirmStatusChange()}>
              {updating ? "Updating…" : confirmTarget?.nextActive ? "Reactivate" : "Suspend account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

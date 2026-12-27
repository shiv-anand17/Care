import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CalendarCheck, Clock, Loader2, MapPin, RefreshCw, XCircle } from "lucide-react";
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
import type { AppointmentItem } from "@/lib/phase4-mappers";
import { canAdminCancelAppointment } from "@/lib/phase5-mappers";
import { adminCancelAppointmentFn, getAdminAppointmentsFn } from "@/lib/phase5.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/admin/appointments")({
  head: () => ({
    meta: pageMeta("Appointments oversight — Care Admin", "Monitor platform appointments and cancel upcoming bookings when needed."),
  }),
  component: AdminAppointmentsPage,
});

function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "upcoming" | "completed" | "cancelled">("all");
  const [dateFilter, setDateFilter] = useState("");
  const [cancelling, setCancelling] = useState<AppointmentItem | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const rows = await getAdminAppointmentsFn();
      setAppointments(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load appointments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmCancel = async () => {
    if (!cancelling) return;
    setWorking(true);
    try {
      const res = await adminCancelAppointmentFn({ data: { appointmentId: cancelling.id } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not cancel appointment.");
        return;
      }
      toast.success("Appointment cancelled");
      setCancelling(null);
      await load();
    } finally {
      setWorking(false);
    }
  };

  const term = query.trim().toLowerCase();
  const filtered = appointments.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (dateFilter && a.dateIso !== dateFilter) return false;
    if (
      term &&
      !`${a.patientName ?? ""} ${a.patientUid ?? ""} ${a.doctorName} ${a.specialization}`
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
        title="Appointment Oversight"
        description="Monitor platform-wide appointments and cancel upcoming bookings if required."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
        <Input
          type="search"
          aria-label="Search appointments"
          placeholder="Search patient, UID, doctor, or specialization"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 bg-card"
        />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger aria-label="Filter by status" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="upcoming">Upcoming</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          aria-label="Filter by date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-11 bg-card"
        />
        {dateFilter && (
          <Button type="button" variant="outline" className="h-11" onClick={() => setDateFilter("")}>
            Clear date
          </Button>
        )}
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading appointments…
          </div>
        </Panel>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load appointments</AlertTitle>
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
          <p className="text-sm text-muted-foreground">No appointments match your filters.</p>
        </Panel>
      ) : (
        <ul className="space-y-3">
          {filtered.map((appt) => (
            <li key={appt.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold">
                    {appt.patientName ?? "Patient"} → {appt.doctorName}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {appt.patientUid ? `${appt.patientUid} · ` : ""}
                    {appt.specialization}
                  </p>
                </div>
                <StatusBadge tone={appt.status === "upcoming" ? "teal" : appt.status === "completed" ? "green" : "gray"}>
                  {appt.status}
                </StatusBadge>
              </div>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
                <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-primary" />{appt.dateLabel}</li>
                <li className="flex items-center gap-2"><Clock className="size-4 text-primary" />{appt.time}</li>
                {appt.clinic && (
                  <li className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{appt.clinic}</li>
                )}
              </ul>
              {canAdminCancelAppointment(appt.status) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setCancelling(appt)}
                >
                  <XCircle className="size-4" />
                  Cancel appointment
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={cancelling !== null} onOpenChange={(open) => !open && setCancelling(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this appointment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the upcoming appointment between {cancelling?.patientName ?? "the patient"} and{" "}
              {cancelling?.doctorName} on {cancelling?.dateLabel} at {cancelling?.time}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={working}>Keep appointment</AlertDialogCancel>
            <AlertDialogAction disabled={working} onClick={() => void confirmCancel()}>
              {working ? "Cancelling…" : "Cancel appointment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

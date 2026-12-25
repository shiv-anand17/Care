import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { ReminderList } from "@/components/dashboard/ReminderList";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import type { ReminderItem } from "@/lib/phase4-mappers";
import {
  createPatientReminderFn,
  deletePatientReminderFn,
  getPatientRemindersFn,
  togglePatientReminderFn,
  updatePatientReminderFn,
} from "@/lib/phase4.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/reminders")({
  head: () => ({
    meta: pageMeta("Medicine reminders — Care", "Today's medicines and which doses you've taken."),
  }),
  component: RemindersPage,
});

function RemindersPage() {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderItem | null>(null);
  const [medicine, setMedicine] = useState("");
  const [dose, setDose] = useState("");
  const [timeLabel, setTimeLabel] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await getPatientRemindersFn();
      setReminders(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setMedicine("");
    setDose("1 tablet");
    setTimeLabel("8:00 AM");
    setNote("");
    setDialogOpen(true);
  };

  const openEdit = (item: ReminderItem) => {
    setEditing(item);
    setMedicine(item.medicine);
    setDose(item.dose);
    setTimeLabel(item.time);
    setNote(item.note);
    setDialogOpen(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!medicine.trim() || !timeLabel.trim()) {
      toast.error("Medicine name and time are required.");
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await updatePatientReminderFn({
            data: { id: editing.id, medicine, dose, timeLabel, note },
          })
        : await createPatientReminderFn({
            data: { medicine, dose, timeLabel, note },
          });

      if (!res.ok) {
        toast.error(res.error ?? "Could not save reminder.");
        return;
      }
      toast.success(editing ? "Reminder updated" : "Reminder added");
      setDialogOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, nextTaken: boolean) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, taken: nextTaken } : r)));
    const res = await togglePatientReminderFn({ data: { id, taken: nextTaken } });
    if (!res.ok) {
      toast.error("Could not update reminder.");
      await load();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deletePatientReminderFn({ data: { id } });
    if (!res.ok) {
      toast.error("Could not delete reminder.");
      return;
    }
    toast.success("Reminder deleted");
    await load();
  };

  const taken = reminders.filter((r) => r.taken).length;

  return (
    <>
      <PageHeader
        title="Reminders"
        description="Tick each dose as you take it."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Add reminder
          </Button>
        }
      />

      <Panel className="mb-5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">Today's progress</span>
          <span className="font-semibold text-primary">{taken} of {reminders.length} taken</span>
        </div>
        <Progress value={reminders.length ? (taken / reminders.length) * 100 : 0} className="mt-3" />
      </Panel>

      <Panel title="Today's medicines">
        {loading ? (
          <div className="flex h-28 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading reminders…
          </div>
        ) : (
          <ReminderList
            reminders={reminders}
            onToggle={(id, next) => void handleToggle(id, next)}
            onEdit={openEdit}
            onDelete={(id) => void handleDelete(id)}
          />
        )}
      </Panel>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit reminder" : "Add medicine reminder"}</DialogTitle>
            <DialogDescription>Set the medicine name, dose, time, and optional note.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rem-medicine">Medicine</Label>
              <Input
                id="rem-medicine"
                value={medicine}
                maxLength={120}
                onChange={(e) => setMedicine(e.target.value)}
                placeholder="e.g. Paracetamol 650 mg"
                className="h-11"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rem-dose">Dose</Label>
                <Input
                  id="rem-dose"
                  value={dose}
                  maxLength={80}
                  onChange={(e) => setDose(e.target.value)}
                  placeholder="1 tablet"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rem-time">Time</Label>
                <Input
                  id="rem-time"
                  value={timeLabel}
                  maxLength={40}
                  onChange={(e) => setTimeLabel(e.target.value)}
                  placeholder="8:00 AM"
                  className="h-11"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rem-note">Note (optional)</Label>
              <Input
                id="rem-note"
                value={note}
                maxLength={160}
                onChange={(e) => setNote(e.target.value)}
                placeholder="After breakfast"
                className="h-11"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save changes" : "Add reminder"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

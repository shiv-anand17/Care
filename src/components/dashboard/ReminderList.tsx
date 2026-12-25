import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { ReminderItem } from "@/lib/phase4-mappers";
import { cn } from "@/lib/utils";

type ReminderListProps = {
  reminders: ReminderItem[];
  onToggle: (id: string, nextTaken: boolean) => void;
  onEdit?: (reminder: ReminderItem) => void;
  onDelete?: (id: string) => void;
};

export function ReminderList({ reminders, onToggle, onEdit, onDelete }: ReminderListProps) {
  if (reminders.length === 0) {
    return <p className="text-sm text-muted-foreground">No medicine reminders added yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {reminders.map((reminder) => (
        <li key={reminder.id} className="flex items-center gap-2">
          <label
            htmlFor={reminder.id}
            className={cn(
              "flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-border px-3 py-3 transition-colors hover:bg-secondary",
              reminder.taken && "bg-secondary",
            )}
          >
            <Checkbox
              id={reminder.id}
              checked={reminder.taken}
              onCheckedChange={(checked) => onToggle(reminder.id, checked === true)}
            />
            <span className="min-w-0 flex-1">
              <span className={cn("block text-sm font-medium", reminder.taken && "text-muted-foreground line-through")}>
                {reminder.medicine}
              </span>
              <span className="block text-xs text-muted-foreground">
                {reminder.dose}{reminder.note ? ` · ${reminder.note}` : ""}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-primary">{reminder.time}</span>
          </label>
          {onEdit && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Edit ${reminder.medicine}`}
              onClick={() => onEdit(reminder)}
            >
              <Pencil className="size-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Delete ${reminder.medicine}`}
              onClick={() => onDelete(reminder.id)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

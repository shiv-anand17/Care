import { Checkbox } from "@/components/ui/checkbox";
import type { Reminder } from "@/data/mock";
import { toggleReminder } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

export function ReminderList({ reminders }: { reminders: Reminder[] }) {
  return (
    <ul className="space-y-2">
      {reminders.map((reminder) => (
        <li key={reminder.id}>
          <label
            htmlFor={reminder.id}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border border-border px-3 py-3 transition-colors hover:bg-secondary",
              reminder.taken && "bg-secondary",
            )}
          >
            <Checkbox id={reminder.id} checked={reminder.taken} onCheckedChange={() => toggleReminder(reminder.id)} />
            <span className="min-w-0 flex-1">
              <span className={cn("block text-sm font-medium", reminder.taken && "text-muted-foreground line-through")}>
                {reminder.medicine}
              </span>
              <span className="block text-xs text-muted-foreground">
                {reminder.dose} · {reminder.note}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-primary">{reminder.time}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

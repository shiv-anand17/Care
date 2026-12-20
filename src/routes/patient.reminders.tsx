import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { ReminderList } from "@/components/dashboard/ReminderList";
import { Progress } from "@/components/ui/progress";
import { useDemoStore } from "@/lib/demo-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/reminders")({
  head: () => ({
    meta: pageMeta("Medicine reminders — MediSphere", "Today's medicines and which doses you've taken."),
  }),
  component: RemindersPage,
});

function RemindersPage() {
  const { reminders } = useDemoStore();
  const taken = reminders.filter((r) => r.taken).length;

  return (
    <>
      <PageHeader title="Reminders" description="Tick each dose as you take it." />
      <Panel className="mb-5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">Today's progress</span>
          <span className="font-semibold text-primary">{taken} of {reminders.length} taken</span>
        </div>
        <Progress value={reminders.length ? (taken / reminders.length) * 100 : 0} className="mt-3" />
      </Panel>
      <Panel title="Today's medicines">
        <ReminderList reminders={reminders} />
      </Panel>
    </>
  );
}

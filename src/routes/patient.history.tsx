import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { historySections, type HistoryKey } from "@/data/patient-mock";
import { useDemoStore } from "@/lib/demo-store";
import { addHistoryItem, removeHistoryItem } from "@/lib/patient-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/history")({
  head: () => ({
    meta: pageMeta("Medical history — Care", "Your allergies, conditions, medications, surgeries and family history."),
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { history } = useDemoStore();

  return (
    <>
      <PageHeader
        title="Medical History"
        description="Keep this up to date. It feeds your health summary and doctor suggestions."
        action={
          <Button asChild variant="outline">
            <Link to="/patient/recommended"><Wand2 className="size-4" />Find doctors for my history</Link>
          </Button>
        }
      />
      <div className="grid gap-5 md:grid-cols-2">
        {historySections.map((section) => (
          <HistoryCard key={section.key} sectionKey={section.key} label={section.label} placeholder={section.placeholder} items={history[section.key]} />
        ))}
      </div>
    </>
  );
}

type HistoryCardProps = { sectionKey: HistoryKey; label: string; placeholder: string; items: string[] };

function HistoryCard({ sectionKey, label, placeholder, items }: HistoryCardProps) {
  const [value, setValue] = useState("");

  const add = (event: FormEvent) => {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    if (items.some((item) => item.toLowerCase() === text.toLowerCase())) {
      toast.info("That is already on the list.");
      return;
    }
    addHistoryItem(sectionKey, text.slice(0, 120));
    setValue("");
  };

  return (
    <Panel title={label}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None added yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="inline-flex max-w-full items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-sm text-accent-foreground">
              <span className="truncate">{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => removeHistoryItem(sectionKey, index)}
                className="flex size-6 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-4 flex gap-2">
        <Input
          aria-label={`Add to ${label.toLowerCase()}`}
          placeholder={placeholder}
          value={value}
          maxLength={120}
          onChange={(event) => setValue(event.target.value)}
          className="h-10"
        />
        <Button type="submit" variant="outline" className="h-10 shrink-0">
          <Plus className="size-4" />Add
        </Button>
      </form>
    </Panel>
  );
}

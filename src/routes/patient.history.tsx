import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Plus, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { historySections, type HistoryKey } from "@/data/patient-mock";
import { emptyHistoryListMap, type HistoryListMap } from "@/lib/clinical-mappers";
import {
  addPatientHistoryItemFn,
  getPatientHistoryFn,
  removePatientHistoryItemFn,
} from "@/lib/clinical.server";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/history")({
  head: () => ({
    meta: pageMeta("Medical history — Care", "Your allergies, conditions, medications, surgeries and family history."),
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [itemsByCategory, setItemsByCategory] = useState<HistoryListMap>(emptyHistoryListMap);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await getPatientHistoryFn();
      setItemsByCategory(data.itemsByCategory);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Medical History"
        description="Keep this up to date. Doctors see it when you approve access."
        action={
          <Button asChild variant="outline">
            <Link to="/patient/recommended"><Wand2 className="size-4" />Find doctors for my history</Link>
          </Button>
        }
      />
      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading medical history…
          </div>
        </Panel>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {historySections.map((section) => (
            <HistoryCard
              key={section.key}
              sectionKey={section.key}
              label={section.label}
              placeholder={section.placeholder}
              items={itemsByCategory[section.key]}
              onChanged={load}
            />
          ))}
        </div>
      )}
    </>
  );
}

type HistoryCardProps = {
  sectionKey: HistoryKey;
  label: string;
  placeholder: string;
  items: Array<{ id: string; text: string }>;
  onChanged: () => Promise<void>;
};

function HistoryCard({ sectionKey, label, placeholder, items, onChanged }: HistoryCardProps) {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    if (items.some((item) => item.text.toLowerCase() === text.toLowerCase())) {
      toast.info("That is already on the list.");
      return;
    }
    setSaving(true);
    try {
      const res = await addPatientHistoryItemFn({ data: { category: sectionKey, text } });
      if (!res.ok) {
        toast.error(res.error ?? "Could not add item.");
        return;
      }
      setValue("");
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    const res = await removePatientHistoryItemFn({ data: { id } });
    if (!res.ok) {
      toast.error("Could not remove item.");
      return;
    }
    await onChanged();
  };

  return (
    <Panel title={label}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None added yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.id} className="inline-flex max-w-full items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-sm text-accent-foreground">
              <span className="truncate">{item.text}</span>
              <button
                type="button"
                aria-label={`Remove ${item.text}`}
                onClick={() => void remove(item.id)}
                className="flex size-6 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => void add(e)} className="mt-4 flex gap-2">
        <Input
          aria-label={`Add to ${label.toLowerCase()}`}
          placeholder={placeholder}
          value={value}
          maxLength={200}
          onChange={(event) => setValue(event.target.value)}
          className="h-10"
        />
        <Button type="submit" variant="outline" disabled={saving} className="h-10 shrink-0">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </Button>
      </form>
    </Panel>
  );
}

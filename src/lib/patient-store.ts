import type {
  HistoryKey,
  LockerDocument,
  PatientProfile,
  PrivacySettings,
  Share,
  SummaryItem,
} from "@/data/patient-mock";
import { updateDemoState, withActivity } from "@/lib/demo-store";

// Actions for the patient portal. Each one updates the shared demo store and, where it
// matters for privacy, adds a line to the patient's activity history.

export function saveProfile(profile: PatientProfile) {
  updateDemoState((s) => withActivity({ ...s, profile }, "Updated profile details"));
}

/** Called after the simulated sign-up: the sample records now belong to the new patient. */
export function registerPatient(details: Pick<PatientProfile, "uid" | "name" | "email" | "phone" | "age" | "gender">) {
  updateDemoState((s) => withActivity({ ...s, profile: { ...s.profile, ...details } }, "Created a Care account"));
}

export function addDocument(document: LockerDocument) {
  updateDemoState((s) =>
    withActivity({ ...s, documents: [document, ...s.documents] }, `Uploaded ${document.name} to the locker`),
  );
}

export function removeDocument(id: string) {
  updateDemoState((s) => {
    const found = s.documents.find((d) => d.id === id);
    const next = { ...s, documents: s.documents.filter((d) => d.id !== id) };
    return found ? withActivity(next, `Deleted ${found.name} from the locker`) : next;
  });
}

export function addHistoryItem(key: HistoryKey, value: string) {
  updateDemoState((s) => ({ ...s, history: { ...s.history, [key]: [...s.history[key], value] } }));
}

export function removeHistoryItem(key: HistoryKey, index: number) {
  updateDemoState((s) => ({ ...s, history: { ...s.history, [key]: s.history[key].filter((_, i) => i !== index) } }));
}

export function setSummaryDraft(items: SummaryItem[] | null) {
  updateDemoState((s) => ({
    ...s,
    summaryDraft: items ? { createdAt: new Date().toISOString(), items } : null,
  }));
}

export function editSummaryItem(id: string, text: string) {
  updateDemoState((s) =>
    s.summaryDraft
      ? { ...s, summaryDraft: { ...s.summaryDraft, items: s.summaryDraft.items.map((i) => (i.id === id ? { ...i, text } : i)) } }
      : s,
  );
}

/** Saves the reviewed draft as the next version. */
export function confirmSummary() {
  updateDemoState((s) => {
    if (!s.summaryDraft) return s;
    const version = s.summaryVersions.length + 1;
    return withActivity(
      {
        ...s,
        summaryDraft: null,
        summaryVersions: [
          { id: `SUM-${version}`, version, confirmedAt: new Date().toISOString(), items: s.summaryDraft.items },
          ...s.summaryVersions,
        ],
      },
      `Confirmed health summary version ${version}`,
    );
  });
}

export function createShare(share: Share) {
  const count = share.documentNames.length + (share.includesSummary ? 1 : 0);
  updateDemoState((s) =>
    withActivity({ ...s, shares: [share, ...s.shares] }, `Shared ${count} item${count === 1 ? "" : "s"} with ${share.doctorName}`),
  );
}

export function revokeShare(id: string) {
  updateDemoState((s) => {
    const found = s.shares.find((share) => share.id === id);
    const next = {
      ...s,
      shares: s.shares.map((share) => (share.id === id ? { ...share, revokedAt: new Date().toISOString() } : share)),
    };
    return found ? withActivity(next, `Revoked ${found.doctorName}'s access`) : next;
  });
}

export function saveSettings(settings: PrivacySettings) {
  updateDemoState((s) => ({ ...s, settings }));
}

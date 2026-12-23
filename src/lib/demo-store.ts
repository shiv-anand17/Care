import { useSyncExternalStore } from "react";
import {
  initialAppointments,
  initialPrescriptions,
  initialReminders,
  type Appointment,
  type Prescription,
  type Reminder,
} from "@/data/mock";
import {
  initialDocuments,
  initialHistory,
  initialProfile,
  initialSettings,
  sampleActivity,
  sampleShares,
  type Activity,
  type LockerDocument,
  type MedicalHistory,
  type PatientProfile,
  type PrivacySettings,
  type Share,
  type SummaryDraft,
  type SummaryVersion,
} from "@/data/patient-mock";

// Demo data shared by the patient and doctor previews. It is changed only from browser
// event handlers and saved in this browser's localStorage, so it survives a reload.
export type DemoState = {
  prescriptions: Prescription[];
  appointments: Appointment[];
  reminders: Reminder[];
  profile: PatientProfile;
  documents: LockerDocument[];
  history: MedicalHistory;
  summaryDraft: SummaryDraft | null;
  summaryVersions: SummaryVersion[];
  shares: Share[];
  activity: Activity[];
  settings: PrivacySettings;
};

const STORAGE_KEY = "care-demo-state-v1";

const initialState: DemoState = {
  prescriptions: initialPrescriptions,
  appointments: initialAppointments,
  reminders: initialReminders,
  profile: initialProfile,
  documents: initialDocuments,
  history: initialHistory,
  summaryDraft: null,
  summaryVersions: [],
  shares: [],
  activity: [],
  settings: initialSettings,
};

let state = initialState;
let loaded = false;
const listeners = new Set<() => void>();

function freshState(): DemoState {
  const now = Date.now();
  return { ...initialState, shares: sampleShares(now), activity: sampleActivity(now) };
}

/** Reads the saved state once, the first time the browser asks for it. */
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    state = saved ? { ...initialState, ...(JSON.parse(saved) as Partial<DemoState>) } : freshState();
  } catch {
    state = freshState();
  }
}

function save() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage is full or blocked: the demo still works until the page reloads.
  }
}

/** Changes the demo state. Call it from event handlers only. */
export function updateDemoState(change: (current: DemoState) => DemoState) {
  load();
  state = change(state);
  save();
  listeners.forEach((listener) => listener());
}

/** Returns a state with one more line in the patient's activity history. */
export function withActivity(current: DemoState, text: string): DemoState {
  const entry: Activity = { id: `ACT-${Date.now()}-${current.activity.length}`, at: new Date().toISOString(), text };
  return { ...current, activity: [entry, ...current.activity].slice(0, 60) };
}

export function resetDemoState() {
  loaded = true;
  state = freshState();
  save();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  load();
  return state;
}

export function useDemoStore(): DemoState {
  return useSyncExternalStore(subscribe, getSnapshot, () => initialState);
}

export function addPrescription(prescription: Prescription) {
  updateDemoState((s) => ({ ...s, prescriptions: [prescription, ...s.prescriptions] }));
}

export function addAppointment(appointment: Appointment) {
  updateDemoState((s) =>
    withActivity(
      { ...s, appointments: [appointment, ...s.appointments] },
      `Booked an appointment with ${appointment.doctor} on ${appointment.date}, ${appointment.time}`,
    ),
  );
}

export function cancelAppointment(id: string) {
  updateDemoState((s) => {
    const found = s.appointments.find((a) => a.id === id);
    const next: DemoState = {
      ...s,
      appointments: s.appointments.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)),
    };
    return found ? withActivity(next, `Cancelled the appointment with ${found.doctor} on ${found.date}`) : next;
  });
}

export function toggleReminder(id: string) {
  updateDemoState((s) => ({
    ...s,
    reminders: s.reminders.map((r) => (r.id === id ? { ...r, taken: !r.taken } : r)),
  }));
}

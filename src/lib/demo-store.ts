import { useSyncExternalStore } from "react";
import {
  initialAppointments,
  initialPrescriptions,
  initialReminders,
  type Appointment,
  type Prescription,
  type Reminder,
} from "@/data/mock";

// In-memory demo data shared between the patient and doctor previews.
// Changed only from browser event handlers; a page reload restores the samples.
type DemoState = { prescriptions: Prescription[]; appointments: Appointment[]; reminders: Reminder[] };

const initialState: DemoState = {
  prescriptions: initialPrescriptions,
  appointments: initialAppointments,
  reminders: initialReminders,
};

let state = initialState;
const listeners = new Set<() => void>();

function setState(next: DemoState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDemoStore(): DemoState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initialState,
  );
}

export function addPrescription(prescription: Prescription) {
  setState({ ...state, prescriptions: [prescription, ...state.prescriptions] });
}

export function addAppointment(appointment: Appointment) {
  setState({ ...state, appointments: [appointment, ...state.appointments] });
}

export function cancelAppointment(id: string) {
  setState({
    ...state,
    appointments: state.appointments.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)),
  });
}

export function toggleReminder(id: string) {
  setState({
    ...state,
    reminders: state.reminders.map((r) => (r.id === id ? { ...r, taken: !r.taken } : r)),
  });
}

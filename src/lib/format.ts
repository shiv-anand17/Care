import { format } from "date-fns";

/** "12 Dec 2026" from an ISO date. */
export function formatDate(iso: string): string {
  return format(new Date(iso), "dd MMM yyyy");
}

/** "12 Dec 2026, 4:05 PM" from an ISO date. */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), "dd MMM yyyy, h:mm a");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/** A short id for new demo records. Call from event handlers only. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
}

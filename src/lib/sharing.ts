import type { Share } from "@/data/patient-mock";

export type ShareStatus = "active" | "expired" | "revoked";

/** How long a patient can share records for. */
export const expiryOptions = [
  { hours: 24, label: "24 hours" },
  { hours: 24 * 7, label: "7 days" },
  { hours: 24 * 30, label: "30 days" },
] as const;

/** A share is active until the patient revokes it or its expiry time passes. */
export function shareStatus(share: Pick<Share, "expiresAt" | "revokedAt">, now: number): ShareStatus {
  if (share.revokedAt) return "revoked";
  return now >= new Date(share.expiresAt).getTime() ? "expired" : "active";
}

export function expiryFrom(now: number, hours: number): string {
  return new Date(now + hours * 60 * 60 * 1000).toISOString();
}

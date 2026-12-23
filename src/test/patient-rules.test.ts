import { describe, expect, it } from "vitest";
import { nearbyDoctors } from "@/data/mock";
import { initialHistory } from "@/data/patient-mock";
import { validateUpload } from "@/lib/locker";
import { recommendDoctors } from "@/lib/recommendations";
import { expiryFrom, shareStatus } from "@/lib/sharing";

const MB = 1024 * 1024;

describe("medical locker uploads", () => {
  it("accepts PDF, JPG, JPEG and PNG files", () => {
    for (const [name, type] of [
      ["report.pdf", "application/pdf"],
      ["scan.jpg", "image/jpeg"],
      ["scan.JPEG", "image/jpeg"],
      ["xray.png", "image/png"],
    ] as const) {
      expect(validateUpload({ name, type, size: MB })).toBeNull();
    }
  });

  it("rejects other file types", () => {
    expect(validateUpload({ name: "notes.docx", type: "application/msword", size: MB })).toMatch(/PDF, JPG, JPEG and PNG/);
    expect(validateUpload({ name: "clip.pdf", type: "video/mp4", size: MB })).not.toBeNull();
  });

  it("rejects files over 10 MB", () => {
    expect(validateUpload({ name: "big.pdf", type: "application/pdf", size: 11 * MB })).toMatch(/10 MB/);
  });
});

describe("record sharing", () => {
  const now = Date.parse("2026-12-23T10:00:00.000Z");

  it("is active until its expiry time, then expired", () => {
    const share = { expiresAt: expiryFrom(now, 24), revokedAt: null };
    expect(shareStatus(share, now)).toBe("active");
    expect(shareStatus(share, now + 23 * 60 * 60 * 1000)).toBe("active");
    expect(shareStatus(share, now + 24 * 60 * 60 * 1000)).toBe("expired");
  });

  it("is revoked as soon as the patient revokes it, even before expiry", () => {
    const share = { expiresAt: expiryFrom(now, 24 * 30), revokedAt: new Date(now).toISOString() };
    expect(shareStatus(share, now + 1)).toBe("revoked");
  });
});

describe("recommended doctors", () => {
  it("suggests a pulmonologist for a patient with asthma", () => {
    const result = recommendDoctors(initialHistory, nearbyDoctors);
    const lungs = result.find((r) => r.specialization === "Pulmonologist");
    expect(lungs?.reasons).toContain("Seasonal asthma");
    expect(lungs?.doctors.map((d) => d.name)).toContain("Dr. Ananya Desai");
  });

  it("suggests nothing when the history is empty and never an unverified doctor", () => {
    const empty = { allergies: [], conditions: [], medications: [], surgeries: [], family: [] };
    expect(recommendDoctors(empty, nearbyDoctors)).toEqual([]);
    const ortho = recommendDoctors({ ...empty, conditions: ["Knee pain"] }, nearbyDoctors);
    expect(ortho[0]?.doctors.every((d) => d.verified)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import {
  formatClinicalDate,
  groupHistoryRows,
  mapDocumentRow,
  mapPrescriptionRow,
  sanitizeStorageFilename,
} from "@/lib/clinical-mappers";

describe("clinical data mappers", () => {
  it("groups medical history rows by category and preserves item IDs", () => {
    const { history, itemsByCategory } = groupHistoryRows([
      { id: "h1", category: "allergies", item_text: "Penicillin", created_at: "2026-12-20T00:00:00Z" },
      { id: "h2", category: "conditions", item_text: "Asthma", created_at: "2026-12-20T01:00:00Z" },
      { id: "h3", category: "medications", item_text: "Montelukast 10 mg", created_at: "2026-12-20T02:00:00Z" },
    ]);

    expect(history.allergies).toEqual(["Penicillin"]);
    expect(history.conditions).toEqual(["Asthma"]);
    expect(history.medications).toEqual(["Montelukast 10 mg"]);
    expect(history.surgeries).toEqual([]);
    expect(itemsByCategory.allergies).toEqual([{ id: "h1", text: "Penicillin" }]);
  });

  it("sanitizes storage filenames without stripping valid extensions", () => {
    expect(sanitizeStorageFilename("  Blood Report (Dec 2026)!.pdf ")).toBe("Blood_Report_Dec_2026_.pdf");
    expect(sanitizeStorageFilename("///")).toBe("document");
  });

  it("maps database document and prescription rows to UI shapes", () => {
    const doc = mapDocumentRow({
      id: "doc-1",
      name: "CBC.pdf",
      category: "Blood Report",
      uploaded_at: "2026-12-25T10:00:00.000Z",
      size_bytes: 204800,
      mime_type: "application/pdf",
    });
    expect(doc.sample).toBe(false);
    expect(doc.sizeBytes).toBe(204800);

    const rx = mapPrescriptionRow({
      rx_code: "RX-9001",
      patient_uid: "PT-8F3K2A",
      prescribed_at: "2026-12-25",
      diagnosis: "Viral fever",
      notes: "Rest and fluids",
      doctorName: "Dr. Meera Iyer",
      specialization: "General Physician",
      clinicName: "CityCare Clinic",
      medicines: [{ name: "Paracetamol 650 mg", dosage: "1 tab", frequency: "TID", duration: "5 days" }],
    });
    expect(rx.id).toBe("RX-9001");
    expect(rx.patientUid).toBe("PT-8F3K2A");
    expect(rx.date).toBe(formatClinicalDate("2026-12-25"));
    expect(rx.medicines).toHaveLength(1);
  });
});

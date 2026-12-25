import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ReminderList } from "@/components/dashboard/ReminderList";
import { BookingDialog } from "@/components/patient/BookingDialog";
import { DoctorCard } from "@/components/patient/DoctorCard";
import type { DirectoryDoctor, ReminderItem } from "@/lib/phase4-mappers";

const navigateMock = vi.fn();
const getDoctorBookedSlotsMock = vi.fn();
const bookAppointmentMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

vi.mock("@/lib/phase4.server", () => ({
  getDoctorBookedSlotsFn: (...args: unknown[]) => getDoctorBookedSlotsMock(...args),
  bookAppointmentFn: (...args: unknown[]) => bookAppointmentMock(...args),
}));

const sampleDoctor: DirectoryDoctor = {
  id: "doc-uuid-1",
  name: "Dr. Meera Iyer",
  specialization: "General Physician",
  clinic: "CityCare Clinic",
  city: "Pune",
  area: "Baner",
  registrationNumber: "MMC-2012-04821",
  qualifications: "MBBS, MD",
  experienceYears: 14,
  fee: 500,
  verified: true,
  times: ["10:00 AM", "11:30 AM"],
};

describe("Phase 4 DoctorCard & BookingDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders verified doctor details and triggers booking & share links", () => {
    const onBook = vi.fn();
    render(
      <ul>
        <DoctorCard doctor={sampleDoctor} onBook={onBook} />
      </ul>,
    );

    expect(screen.getByText("Dr. Meera Iyer")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText(/MMC-2012-04821/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Book appointment/i }));
    expect(onBook).toHaveBeenCalledWith(sampleDoctor);

    const shareLink = screen.getByRole("link", { name: /Share records with Dr\. Meera Iyer/i });
    expect(shareLink).toHaveAttribute("href", "/patient/sharing");
  });

  it("disables already booked slots and submits available booking", async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const dd = String(tomorrow.getDate()).padStart(2, "0");
    const tomorrowIso = `${yyyy}-${mm}-${dd}`;

    getDoctorBookedSlotsMock.mockResolvedValue([{ dateIso: tomorrowIso, time: "10:00 AM" }]);
    bookAppointmentMock.mockResolvedValue({ ok: true, id: "appt-123" });

    const onClose = vi.fn();
    render(<BookingDialog doctor={sampleDoctor} onClose={onClose} />);

    await waitFor(() => {
      expect(getDoctorBookedSlotsMock).toHaveBeenCalledWith({ data: { doctorId: "doc-uuid-1" } });
    });

    const takenBtn = screen.getByRole("button", { name: "10:00 AM" });
    expect(takenBtn).toBeDisabled();

    const freeBtn = screen.getByRole("button", { name: "11:30 AM" });
    expect(freeBtn).not.toBeDisabled();
    fireEvent.click(freeBtn);

    fireEvent.change(screen.getByLabelText(/Reason for visit/i), {
      target: { value: "Fever follow-up" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Confirm booking/i }));

    await waitFor(() => {
      expect(bookAppointmentMock).toHaveBeenCalledWith({
        data: {
          doctorId: "doc-uuid-1",
          dateIso: tomorrowIso,
          time: "11:30 AM",
          reason: "Fever follow-up",
        },
      });
    });

    expect(onClose).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith({ to: "/patient/appointments" });
  });

  it("refreshes booked slots when server rejects a conflicting slot", async () => {
    getDoctorBookedSlotsMock.mockResolvedValue([]);
    bookAppointmentMock.mockResolvedValue({
      ok: false,
      error: "That time slot was just booked. Please choose another.",
    });

    const onClose = vi.fn();
    render(<BookingDialog doctor={sampleDoctor} onClose={onClose} />);

    await waitFor(() => {
      expect(getDoctorBookedSlotsMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "10:00 AM" }));
    fireEvent.click(screen.getByRole("button", { name: /Confirm booking/i }));

    await waitFor(() => {
      expect(getDoctorBookedSlotsMock).toHaveBeenCalledTimes(2);
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Phase 4 ReminderList", () => {
  it("supports toggling, editing, and deleting reminders", () => {
    const reminders: ReminderItem[] = [
      { id: "r1", medicine: "Paracetamol 650 mg", dose: "1 tablet", time: "8:00 AM", note: "After food", taken: false },
    ];
    const onToggle = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <ReminderList
        reminders={reminders}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole("checkbox"));
    expect(onToggle).toHaveBeenCalledWith("r1", true);

    fireEvent.click(screen.getByRole("button", { name: "Edit Paracetamol 650 mg" }));
    expect(onEdit).toHaveBeenCalledWith(reminders[0]);

    fireEvent.click(screen.getByRole("button", { name: "Delete Paracetamol 650 mg" }));
    expect(onDelete).toHaveBeenCalledWith("r1");
  });
});

import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Route as AdminLoginRoute } from "@/routes/admin_.login";

const navigateMock = vi.fn();
const invalidateMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const signOutMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: unknown }) => ({
    options,
  }),
  Link: ({ children, to, ...rest }: { children: ReactNode; to: string }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  redirect: vi.fn(),
  useNavigate: () => navigateMock,
  useRouter: () => ({ invalidate: invalidateMock }),
}));

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      signInWithPassword: (...args: unknown[]) => signInWithPasswordMock(...args),
      signOut: (...args: unknown[]) => signOutMock(...args),
    },
  }),
}));

vi.mock("@/lib/auth.server", () => ({
  getSessionUserFn: (...args: unknown[]) => getSessionUserMock(...args),
}));

const AdminLoginPage = AdminLoginRoute.options.component as () => ReactNode;

describe("AdminLoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signOutMock.mockResolvedValue({ error: null });
    invalidateMock.mockResolvedValue(undefined);
    navigateMock.mockResolvedValue(undefined);
  });

  it("renders email, password with visibility toggle, and no public admin signup", () => {
    render(<AdminLoginPage />);

    expect(screen.getByLabelText("Administrator email")).toBeInTheDocument();
    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    expect(screen.queryByRole("button", { name: /sign up|register/i })).not.toBeInTheDocument();
  });

  it("rejects non-admin users, signs them out, and does not redirect to /admin", async () => {
    signInWithPasswordMock.mockResolvedValue({ error: null });
    getSessionUserMock.mockResolvedValue({
      id: "patient-1",
      email: "patient@example.com",
      fullName: "Test Patient",
      phone: null,
      role: "patient",
      patientProfile: null,
      doctorProfile: null,
    });

    render(<AdminLoginPage />);

    fireEvent.change(screen.getByLabelText("Administrator email"), {
      target: { value: "patient@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in to admin portal/i }));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
    });
    expect(navigateMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(/restricted to verified Care administrators/i),
    ).toBeInTheDocument();
  });

  it("navigates to /admin when getSessionUserFn confirms admin role", async () => {
    signInWithPasswordMock.mockResolvedValue({ error: null });
    getSessionUserMock.mockResolvedValue({
      id: "admin-1",
      email: "admin@care.example",
      fullName: "Care Admin",
      phone: null,
      role: "admin",
      patientProfile: null,
      doctorProfile: null,
    });

    render(<AdminLoginPage />);

    fireEvent.change(screen.getByLabelText("Administrator email"), {
      target: { value: "admin@care.example" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "AdminPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in to admin portal/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: "/admin" });
    });
    expect(signOutMock).not.toHaveBeenCalled();
  });
});

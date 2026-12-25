import "@tanstack/react-start/server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

function getOtpSecret(): string {
  const secret =
    process.env["OTP_HMAC_SECRET"]?.trim() ||
    process.env["SUPABASE_SERVICE_ROLE_KEY"]?.trim() ||
    "";

  if (!secret) {
    throw new Error("OTP_HMAC_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set on the server.");
  }
  return secret;
}

/** Generates a cryptographically secure 6-digit OTP. */
export function generateSecureOtp(): string {
  return String(randomInt(100_000, 1_000_000));
}

/** Computes an HMAC-SHA256 digest bound to the request ID and OTP. */
export function hashOtp(requestId: string, otp: string): string {
  return createHmac("sha256", getOtpSecret()).update(`${requestId}:${otp}`).digest("hex");
}

/** Constant-time comparison of a submitted OTP against its stored HMAC hash. */
export function verifyOtpHash(requestId: string, otp: string, storedHash: string): boolean {
  const candidate = Buffer.from(hashOtp(requestId, otp), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  if (!domain) return "***";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export type OtpDeliveryResult =
  | { sent: true; provider: "resend" }
  | { sent: false; reason: string };

/**
 * Delivers the 6-digit consent OTP to the patient's verified email address.
 * Requires RESEND_API_KEY and OTP_FROM_EMAIL in server environment variables.
 */
export async function deliverOtpToPatientEmail(params: {
  toEmail: string;
  patientName: string;
  doctorName: string;
  otp: string;
  expiresMinutes: number;
}): Promise<OtpDeliveryResult> {
  const apiKey = process.env["RESEND_API_KEY"]?.trim() ?? "";
  const fromEmail = process.env["OTP_FROM_EMAIL"]?.trim() ?? "";

  if (!apiKey || !fromEmail) {
    return {
      sent: false,
      reason:
        "OTP email delivery is not configured. Set RESEND_API_KEY and OTP_FROM_EMAIL on the server.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: "Care — Your one-time medical record access code",
        text: [
          `Hello ${params.patientName},`,
          "",
          `${params.doctorName} is requesting temporary (20-minute) access to your Care medical records.`,
          `Your 6-digit approval OTP is: ${params.otp}`,
          "",
          `This code expires in ${params.expiresMinutes} minutes. If you did not expect this request, do not share this code.`,
        ].join("\n"),
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      return {
        sent: false,
        reason: `Email provider returned HTTP ${response.status}${detail ? `: ${detail.slice(0, 140)}` : ""}`,
      };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Failed to reach OTP email provider.",
    };
  }
}

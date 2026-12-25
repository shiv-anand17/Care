import { useState, type FormEvent } from "react";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { PATIENT_UID_PATTERN } from "@/lib/auth-schemas";
import { requestPatientAccessFn, verifyPatientOtpFn } from "@/lib/consent.server";

export type VerifiedAccessSession = {
  uid: string;
  sessionId: string;
  expiresAt: string;
};

type UidAccessCardProps = {
  initialUid: string;
  onVerified: (session: VerifiedAccessSession) => void;
};

/** "Enter Patient UID" box. Sends a server-generated OTP to the patient and verifies it server-side. */
export function UidAccessCard({ initialUid, onVerified }: UidAccessCardProps) {
  const [uid, setUid] = useState(initialUid);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const requestAccess = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = uid.trim().toUpperCase();
    if (!PATIENT_UID_PATTERN.test(cleaned)) {
      setError("Enter a UID like PT-8F3K2A");
      return;
    }

    setRequesting(true);
    setError("");
    try {
      const result = await requestPatientAccessFn({ data: { patientUid: cleaned } });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setUid(cleaned);
      setRequestId(result.requestId);
      setMaskedEmail(result.maskedEmail);
      setOtp("");
      setOtpError("");
      setDialogOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request access.");
    } finally {
      setRequesting(false);
    }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setOtpError("Enter the 6-digit code");
      return;
    }
    setVerifying(true);
    setOtpError("");
    try {
      const result = await verifyPatientOtpFn({ data: { requestId, otp } });
      if (!result.ok) {
        setOtpError(result.error);
        return;
      }
      setDialogOpen(false);
      onVerified({
        uid,
        sessionId: result.sessionId,
        expiresAt: result.expiresAt,
      });
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <section className="rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-lift">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15">
          <KeyRound className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Enter Patient UID</h2>
          <p className="text-sm opacity-90">The patient confirms with a 6-digit OTP before you see anything.</p>
        </div>
      </div>
      <form onSubmit={(e) => void requestAccess(e)} noValidate className="mt-5">
        <Label htmlFor="patient-uid" className="sr-only">Patient UID</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="patient-uid"
            value={uid}
            onChange={(event) => {
              setUid(event.target.value);
              setError("");
            }}
            placeholder="PT-8F3K2A"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            className="h-12 border-transparent bg-primary-foreground font-mono text-base uppercase tracking-widest text-foreground placeholder:normal-case placeholder:tracking-normal"
          />
          <Button type="submit" variant="secondary" disabled={requesting} className="h-12 shrink-0 px-6">
            {requesting && <Loader2 className="size-4 animate-spin" />}
            {requesting ? "Sending OTP…" : "Request access"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-sm font-medium">{error}</p>
        ) : (
          <p className="mt-2 text-xs opacity-80">Access is granted for 20 minutes after patient OTP approval.</p>
        )}
      </form>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <span className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground sm:mx-0">
              <ShieldCheck className="size-6" />
            </span>
            <DialogTitle>Enter the patient's OTP</DialogTitle>
            <DialogDescription>
              We sent a 6-digit code to <span className="font-semibold text-foreground">{maskedEmail}</span> for UID{" "}
              <span className="font-mono font-semibold text-foreground">{uid}</span>. Ask the patient to read it to you.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-2 py-2">
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(value) => {
                setOtp(value);
                setOtpError("");
              }}
              aria-label="One-time code"
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot key={index} index={index} className="size-11 text-lg sm:size-12" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {otpError ? (
              <p role="alert" className="text-xs font-medium text-destructive">{otpError}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Code expires in 10 minutes.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => void verify()} disabled={verifying}>
              {verifying && <Loader2 className="size-4 animate-spin" />}
              {verifying ? "Verifying…" : "Verify and open record"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

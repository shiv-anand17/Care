import { useState, type FormEvent } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updatePatientProfileFn } from "@/lib/clinical.server";
import { pageMeta } from "@/lib/seo";
import { Route as PatientLayoutRoute } from "./patient";

export const Route = createFileRoute("/patient/profile")({
  head: () => ({
    meta: pageMeta("Profile — Care", "Manage your personal details, blood group and emergency contact."),
  }),
  component: PatientProfilePage,
});

const genders = ["Female", "Male", "Other", "Prefer not to say"];
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function PatientProfilePage() {
  const { user } = PatientLayoutRoute.useRouteContext();
  const router = useRouter();
  const pp = user.patientProfile;

  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [age, setAge] = useState(pp?.age != null ? String(pp.age) : "");
  const [gender, setGender] = useState(pp?.gender ?? "");
  const [bloodGroup, setBloodGroup] = useState(pp?.bloodGroup ?? "");
  const [address, setAddress] = useState(pp?.address ?? "");
  const [emergencyContact, setEmergencyContact] = useState(pp?.emergencyContact ?? "");
  const [saving, setSaving] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await updatePatientProfileFn({
        data: {
          fullName,
          phone,
          age,
          gender,
          bloodGroup,
          address,
          emergencyContact,
        },
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update profile.");
        return;
      }
      await router.invalidate();
      toast.success("Profile updated");
    } finally {
      setSaving(false);
    }
  };

  const uid = pp?.patientUid ?? "";

  return (
    <>
      <PageHeader title="Profile" description="Your personal details and Patient UID." />

      <div className="space-y-5">
        <Panel title="Patient UID">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-2xl font-semibold tracking-widest text-primary">{uid || "—"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Share this UID with your doctor when granting access to your records.
              </p>
            </div>
            {uid && <CopyButton value={uid} label="Copy UID" />}
          </div>
        </Panel>

        <Panel title="Personal details">
          <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="h-11 bg-secondary"
                />
                <p className="text-xs text-muted-foreground">Email is managed through account authentication.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-age">Age</Label>
                <Input
                  id="profile-age"
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-gender">Gender</Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger id="profile-gender" className="h-11 w-full">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    {genders.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-blood">Blood group</Label>
                <Select value={bloodGroup} onValueChange={setBloodGroup}>
                  <SelectTrigger id="profile-blood" className="h-11 w-full">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent>
                    {bloodGroups.map((bg) => (
                      <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-address">Address</Label>
                <Input
                  id="profile-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-emergency">Emergency contact</Label>
                <Input
                  id="profile-emergency"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name · Phone number"
                  className="h-11"
                />
              </div>
            </div>

            <Button type="submit" size="lg" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}

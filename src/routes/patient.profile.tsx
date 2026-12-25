import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader, Panel } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PatientProfile } from "@/data/patient-mock";
import { useDemoStore } from "@/lib/demo-store";
import { saveProfile } from "@/lib/patient-store";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/patient/profile")({
  head: () => ({
    meta: pageMeta("Profile — Care", "Manage your personal details, blood group and emergency contact."),
  }),
  component: PatientProfilePage,
});

const genders = ["Female", "Male", "Other", "Prefer not to say"];
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function PatientProfilePage() {
  const { profile } = useDemoStore();
  const [form, setForm] = useState<PatientProfile>(profile);

  const update = (key: keyof PatientProfile, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    saveProfile({
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      age: form.age.trim(),
      address: form.address.trim(),
      emergencyContact: form.emergencyContact.trim(),
    });
    toast.success("Profile updated");
  };

  return (
    <>
      <PageHeader title="Profile" description="Your personal details and Patient UID." />

      <div className="space-y-5">
        <Panel title="Patient UID">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-2xl font-semibold tracking-widest text-primary">{profile.uid}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Share this UID with your doctor when granting access to your records.
              </p>
            </div>
            <CopyButton value={profile.uid} label="Copy UID" />
          </div>
        </Panel>

        <Panel title="Personal details">
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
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
                  value={form.age}
                  onChange={(e) => update("age", e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-gender">Gender</Label>
                <Select value={form.gender} onValueChange={(v) => update("gender", v)}>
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
                <Select value={form.bloodGroup} onValueChange={(v) => update("bloodGroup", v)}>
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
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-emergency">Emergency contact</Label>
                <Input
                  id="profile-emergency"
                  value={form.emergencyContact}
                  onChange={(e) => update("emergencyContact", e.target.value)}
                  placeholder="Name · Phone number"
                  className="h-11"
                />
              </div>
            </div>

            <Button type="submit" size="lg">
              <Save className="size-4" />
              Save changes
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}

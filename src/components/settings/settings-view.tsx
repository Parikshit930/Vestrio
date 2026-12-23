"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Loader2, Save, Shield, Trash2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ProfileRow } from "@/lib/supabase/types";

export function SettingsView({ initialProfile }: { initialProfile: ProfileRow | null }) {
  const [fullName, setFullName] = React.useState(initialProfile?.full_name || "");
  const [headline, setHeadline] = React.useState(initialProfile?.headline || "");
  const [bio, setBio] = React.useState(initialProfile?.bio || "");
  const [availability, setAvailability] = React.useState(
    initialProfile?.availability_hours_per_week ? String(initialProfile.availability_hours_per_week) : "",
  );
  const [visibility, setVisibility] = React.useState(initialProfile?.visibility || "members_only");
  const [workArrangement, setWorkArrangement] = React.useState(initialProfile?.work_arrangement || "remote");
  const [compensation, setCompensation] = React.useState(initialProfile?.compensation_preference || "equity");
  const [cityRegion, setCityRegion] = React.useState(initialProfile?.city_region || "");
  const [saving, setSaving] = React.useState(false);

  const [privacyType, setPrivacyType] = React.useState("grievance");
  const [privacyDesc, setPrivacyDesc] = React.useState("");
  const [deleteReason, setDeleteReason] = React.useState("");
  const [deletePhrase, setDeletePhrase] = React.useState("");
  const [busyPrivacy, setBusyPrivacy] = React.useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          headline: headline.trim(),
          bio: bio.trim(),
          availabilityHoursPerWeek: availability ? Number(availability) : null,
          visibility,
          workArrangement,
          compensationPreference: compensation,
          cityRegion: cityRegion.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not update profile.");
        return;
      }
      toast.success("Profile updated.");
    } finally {
      setSaving(false);
    }
  };

  const submitPrivacyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyPrivacy(true);
    try {
      const res = await fetch("/api/v1/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "privacy_request",
          payload: {
            requestType: privacyType,
            description: privacyDesc.trim(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not submit request.");
        return;
      }
      toast.success("Privacy request logged with tracking ID.");
      setPrivacyDesc("");
    } finally {
      setBusyPrivacy(false);
    }
  };

  const requestDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyPrivacy(true);
    try {
      const res = await fetch("/api/v1/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_account",
          payload: {
            reason: deleteReason.trim(),
            confirmPhrase: deletePhrase,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Confirmation phrase did not match.");
        return;
      }
      toast.success("Account deletion request scheduled (30-day cancellation grace period).");
      setDeletePhrase("");
      setDeleteReason("");
    } finally {
      setBusyPrivacy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Profile &amp; Visibility</CardTitle>
          <CardDescription>
            Control what other members and the public can discover about you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Full name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">City / region</label>
                <Input value={cityRegion} onChange={(e) => setCityRegion(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Headline</label>
              <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Introduction</label>
              <Textarea value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as ProfileRow["visibility"])}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="members_only">Members only</option>
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Hours / week</label>
                <Input
                  type="number"
                  min={1}
                  max={80}
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Work mode</label>
                <select
                  value={workArrangement}
                  onChange={(e) => setWorkArrangement(e.target.value as NonNullable<ProfileRow["work_arrangement"]>)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Compensation</label>
                <select
                  value={compensation}
                  onChange={(e) => setCompensation(e.target.value as NonNullable<ProfileRow["compensation_preference"]>)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="equity">Equity</option>
                  <option value="hybrid_paid_equity">Paid + Equity</option>
                  <option value="paid">Paid</option>
                  <option value="stipend">Stipend</option>
                  <option value="volunteer">Volunteer</option>
                  <option value="undecided">Undecided</option>
                </select>
              </div>
            </div>
            <Button type="submit" variant="lime" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Privacy & Data Rights */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-lime" />
                Privacy &amp; Data Rights (DPDP Readiness)
              </CardTitle>
              <CardDescription>
                Export your data or submit tracked correction, consent withdrawal, or grievance requests.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <a href="/api/v1/privacy/export" download>
                <Download className="h-4 w-4" />
                Export JSON
              </a>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitPrivacyRequest} className="space-y-3">
            <select
              value={privacyType}
              onChange={(e) => setPrivacyType(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)] sm:w-72"
            >
              <option value="grievance">Grievance / Content Complaint</option>
              <option value="access">Data Access Request</option>
              <option value="correction">Data Correction Request</option>
              <option value="withdrawal">Withdraw Consent</option>
              <option value="erasure">Erasure Request</option>
            </select>
            <Textarea
              required
              minLength={10}
              value={privacyDesc}
              onChange={(e) => setPrivacyDesc(e.target.value)}
              placeholder="Describe your privacy or grievance request in detail."
            />
            <Button type="submit" variant="outline" disabled={busyPrivacy}>
              Submit Request
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danger zone: Account deletion */}
      <Card className="border-danger/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-4 w-4" />
            Request Account Deletion
          </CardTitle>
          <CardDescription>
            Schedules account purge with a 30-day cancellation grace period. Audit records may be
            retained only where required by law.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={requestDeletion} className="space-y-3">
            <Input
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Optional reason for leaving"
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                required
                value={deletePhrase}
                onChange={(e) => setDeletePhrase(e.target.value)}
                placeholder='Type "DELETE MY ACCOUNT"'
                className="flex-1"
              />
              <Button type="submit" variant="danger" disabled={busyPrivacy}>
                <Trash2 className="h-4 w-4" />
                Schedule Deletion
              </Button>
            </div>
            <Badge variant="muted">Action is reversible for 30 days</Badge>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

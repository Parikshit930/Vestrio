"use client";

import * as React from "react";
import { toast } from "sonner";
import Link from "next/link";
import { Bookmark, Send, Flag, Loader2, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StartupDetailActionsProps {
  startupId: string;
  isAuthenticated: boolean;
  isOwner: boolean;
  initialSaved: boolean;
}

export function StartupDetailActions({
  startupId,
  isAuthenticated,
  isOwner,
  initialSaved,
}: StartupDetailActionsProps) {
  const router = useRouter();
  const [saved, setSaved] = React.useState(initialSaved);
  const [showApply, setShowApply] = React.useState(false);
  const [pitch, setPitch] = React.useState("");
  const [relevantUrl, setRelevantUrl] = React.useState("");
  const [hours, setHours] = React.useState("15");
  const [busy, setBusy] = React.useState(false);
  const [showReport, setShowReport] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("");

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      router.push(`/login?next=/startups/${startupId}`);
      return;
    }
    const res = await fetch("/api/v1/saved-startups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startupId }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json?.error?.message || "Could not update bookmark.");
      return;
    }
    setSaved(json.data.saved);
    toast.success(json.data.saved ? "Saved startup" : "Removed from saved");
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/v1/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupId,
          pitch: pitch.trim(),
          relevantUrl: relevantUrl.trim(),
          availabilityHoursPerWeek: hours ? Number(hours) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not submit application.");
        return;
      }
      toast.success("Application submitted!");
      setShowApply(false);
      setPitch("");
      setRelevantUrl("");
    } catch {
      toast.error("Network error submitting application.");
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "startup",
          targetId: startupId,
          category: "other",
          description: reportReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not submit report.");
        return;
      }
      toast.success("Report submitted for review.");
      setShowReport(false);
      setReportReason("");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Archive and remove this startup listing?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/startups/${startupId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not archive startup.");
        return;
      }
      toast.success("Startup archived.");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {isOwner ? (
          <>
            <Button asChild variant="lime" size="sm">
              <Link href={`/startups/${startupId}/edit`}>
                <Pencil className="h-4 w-4" />
                Edit Startup
              </Link>
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={busy}>
              <Trash2 className="h-4 w-4" />
              Archive Startup
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="lime"
              onClick={() => {
                if (!isAuthenticated) router.push(`/login?next=/startups/${startupId}`);
                else setShowApply((p) => !p);
              }}
            >
              <Send className="h-4 w-4" />
              Apply to Join
            </Button>
            <Button variant="outline" onClick={handleToggleSave}>
              <Bookmark className={`h-4 w-4 ${saved ? "fill-lime text-lime" : ""}`} />
              {saved ? "Saved" : "Save"}
            </Button>
            {isAuthenticated ? (
              <Button variant="ghost" size="sm" onClick={() => setShowReport((p) => !p)}>
                <Flag className="h-4 w-4" />
                Report
              </Button>
            ) : null}
          </>
        )}
      </div>

      {showApply ? (
        <Card className="border-lime/40">
          <CardHeader>
            <CardTitle className="text-base">Submit your application</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleApply} className="space-y-3">
              <Textarea
                required
                minLength={10}
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                placeholder="Explain why this problem excites you and what skills you bring."
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="text"
                  inputMode="url"
                  value={relevantUrl}
                  onChange={(e) => setRelevantUrl(e.target.value)}
                  placeholder="portfolio or github link (optional)"
                />
                <Input
                  type="number"
                  min={1}
                  max={80}
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="Hours / week"
                />
              </div>
              <Button type="submit" variant="lime" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Send Application
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {showReport ? (
        <Card className="border-danger/30">
          <CardContent className="p-4">
            <form onSubmit={handleReport} className="space-y-3">
              <p className="text-xs font-semibold text-danger">Report this listing</p>
              <Textarea
                required
                minLength={10}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe the policy violation, spam, fraud, or unlawful content concern."
              />
              <Button type="submit" variant="danger" size="sm" disabled={busy}>
                Submit Report
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

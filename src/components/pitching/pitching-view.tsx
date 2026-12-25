"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Calendar,
  ExternalLink,
  FileUp,
  Megaphone,
  Plus,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

interface PitchItem {
  id: string;
  owner_id: string;
  startup_name: string;
  title: string;
  one_liner: string;
  problem: string;
  solution: string;
  market_opportunity: string;
  business_model: string;
  traction: string;
  help_needed: string;
  industry: string;
  stage: string;
  pitch_type: string;
  deck_url: string | null;
  deck_storage_path: string | null;
  video_url: string | null;
  scheduled_at: string | null;
  duration_minutes: number;
  visibility: string;
  status: string;
  created_at: string;
}

interface PitchingViewProps {
  currentUserId: string;
  initialSavedIds: string[];
}

type PitchTab = "discover" | "mine" | "upcoming";

const STAGES = [
  "idea",
  "research",
  "validation",
  "prototype",
  "mvp",
  "beta",
  "early_traction",
  "launched",
  "growth",
] as const;

export function PitchingView({ currentUserId, initialSavedIds }: PitchingViewProps) {
  const [tab, setTab] = React.useState<PitchTab>("discover");
  const [pitches, setPitches] = React.useState<PitchItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [savedIds, setSavedIds] = React.useState<Set<string>>(() => new Set(initialSavedIds));
  const [showCreate, setShowCreate] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [search, setSearch] = React.useState("");

  // Create form state
  const [startupName, setStartupName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [oneLiner, setOneLiner] = React.useState("");
  const [problem, setProblem] = React.useState("");
  const [solution, setSolution] = React.useState("");
  const [helpNeeded, setHelpNeeded] = React.useState("");
  const [industry, setIndustry] = React.useState("SaaS");
  const [stage, setStage] = React.useState<(typeof STAGES)[number]>("idea");
  const [pitchType, setPitchType] = React.useState<
    "public_showcase" | "community_pitch" | "private_invite" | "live_session"
  >("public_showcase");
  const [visibility, setVisibility] = React.useState<"public" | "members_only" | "private">("public");
  const [deckUrl, setDeckUrl] = React.useState("");
  const [deckStoragePath, setDeckStoragePath] = React.useState<string | null>(null);
  const [deckFileName, setDeckFileName] = React.useState<string | null>(null);
  const [uploadingDeck, setUploadingDeck] = React.useState(false);
  const [videoUrl, setVideoUrl] = React.useState("");
  const [scheduledLocal, setScheduledLocal] = React.useState("");

  const handleDeckUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingDeck(true);
    try {
      const form = new FormData();
      form.append("bucket", "portfolios");
      form.append("file", file);
      const res = await fetch("/api/v1/uploads", { method: "POST", body: form });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { storagePath?: string; fileName?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data?.storagePath) {
        toast.error(json.error?.message || "Could not upload pitch deck.");
        return;
      }
      setDeckStoragePath(json.data.storagePath);
      setDeckFileName(json.data.fileName || file.name);
      toast.success("Pitch deck uploaded securely.");
    } catch {
      toast.error("Network error while uploading deck.");
    } finally {
      setUploadingDeck(false);
    }
  };

  const handleOpenUploadedDeck = async (pitchId: string) => {
    try {
      const res = await fetch(`/api/v1/pitches/${pitchId}/deck`);
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data?.url) {
        toast.error(json.error?.message || "Unable to open pitch deck.");
        return;
      }
      window.open(json.data.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Network error opening deck.");
    }
  };

  const fetchPitches = React.useCallback(async (scope: PitchTab, q: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/v1/pitches?${params.toString()}`);
      const json = (await res.json()) as { ok?: boolean; data?: PitchItem[] };
      if (json.ok && Array.isArray(json.data)) {
        setPitches(json.data);
      } else {
        setPitches([]);
      }
    } catch {
      toast.error("Could not load pitches right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchPitches(tab, search);
    }, search ? 260 : 0);
    return () => window.clearTimeout(timer);
  }, [tab, search, fetchPitches]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startupName.trim().length < 2 || title.trim().length < 3 || oneLiner.trim().length < 8) {
      toast.error("Please fill in startup name, pitch title, and one-line pitch.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/pitches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startupName: startupName.trim(),
          title: title.trim(),
          oneLiner: oneLiner.trim(),
          problem: problem.trim(),
          solution: solution.trim(),
          helpNeeded: helpNeeded.trim(),
          industry: industry.trim() || "Technology",
          stage,
          pitchType,
          visibility,
          deckUrl: deckUrl.trim() || null,
          deckStoragePath,
          videoUrl: videoUrl.trim() || null,
          scheduledAt: scheduledLocal ? new Date(scheduledLocal).toISOString() : null,
          status: "published",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not publish pitch.");
        return;
      }

      toast.success("Pitch published!");
      setShowCreate(false);
      setStartupName("");
      setTitle("");
      setOneLiner("");
      setProblem("");
      setSolution("");
      setHelpNeeded("");
      setDeckUrl("");
      setDeckStoragePath(null);
      setDeckFileName(null);
      setVideoUrl("");
      setScheduledLocal("");
      setTab("mine");
      void fetchPitches("mine", "");
    } catch {
      toast.error("Network error while publishing pitch.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSave = async (pitchId: string) => {
    try {
      const res = await fetch(`/api/v1/pitches/${pitchId}/interest`, { method: "POST" });
      const json = (await res.json()) as { ok?: boolean; data?: { saved?: boolean } };
      if (!res.ok || !json.ok) {
        toast.error("Could not update saved state.");
        return;
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (json.data?.saved) next.add(pitchId);
        else next.delete(pitchId);
        return next;
      });
      toast.success(json.data?.saved ? "Pitch saved." : "Removed from saved.");
    } catch {
      toast.error("Network error.");
    }
  };

  const handleDelete = async (pitchId: string) => {
    try {
      const res = await fetch(`/api/v1/pitches/${pitchId}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not delete pitch.");
        return;
      }
      setPitches((prev) => prev.filter((p) => p.id !== pitchId));
      toast.success("Pitch removed.");
    } catch {
      toast.error("Network error.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Vestrio Pitching
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
            Startup Pitch Centre
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Present your startup idea, share decks safely, and connect with interested collaborators.
          </p>
        </div>
        <Button type="button" variant="lime" size="sm" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showCreate ? "Close Form" : "Create Pitch"}
        </Button>
      </div>

      {showCreate ? (
        <Card className="glass-card">
          <CardContent className="p-6">
            <h2 className="font-display text-lg font-semibold">Publish a Startup Pitch</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Private pitches stay hidden from other users. Never publish confidential IP publicly.
            </p>
            <form onSubmit={handleCreate} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Startup Name *
                <input
                  required
                  value={startupName}
                  onChange={(e) => setStartupName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="Your startup name"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Pitch Title *
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="Short pitch headline"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                One-Line Pitch *
                <input
                  required
                  value={oneLiner}
                  onChange={(e) => setOneLiner(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="Who you help, what problem you solve, and how."
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Problem
                <textarea
                  rows={3}
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Solution
                <textarea
                  rows={3}
                  value={solution}
                  onChange={(e) => setSolution(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                What Help / Collaborators Do You Need?
                <input
                  value={helpNeeded}
                  onChange={(e) => setHelpNeeded(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="e.g. Technical co-founder, product designer, growth lead"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Industry
                <input
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Stage
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as (typeof STAGES)[number])}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {humanizeEnum(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Pitch Type
                <select
                  value={pitchType}
                  onChange={(e) =>
                    setPitchType(
                      e.target.value as
                        | "public_showcase"
                        | "community_pitch"
                        | "private_invite"
                        | "live_session",
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                >
                  <option value="public_showcase">Public Showcase</option>
                  <option value="community_pitch">Community Pitch</option>
                  <option value="live_session">Scheduled Live Presentation</option>
                  <option value="private_invite">Private Invite-Only</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Visibility
                <select
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as "public" | "members_only" | "private")
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                >
                  <option value="public">Public</option>
                  <option value="members_only">Registered Vestrio Members</option>
                  <option value="private">Private (only me)</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Pitch Deck URL (optional https://)
                <input
                  value={deckUrl}
                  onChange={(e) => setDeckUrl(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="https://..."
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Video Demo Link (optional https://)
                <input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="https://..."
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                Upload Pitch Deck PDF / Image (private storage, max 10 MB — optional)
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/40 px-3 py-2.5">
                  <FileUp className="h-4 w-4 text-lime shrink-0" />
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    disabled={uploadingDeck}
                    onChange={(e) => void handleDeckUpload(e.target.files?.[0] ?? null)}
                    className="text-xs text-[var(--fg)] file:mr-3 file:rounded-lg file:border-0 file:bg-lime/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-lime hover:file:bg-lime/25 cursor-pointer"
                  />
                  {uploadingDeck ? (
                    <span className="text-[11px] text-lime">Uploading securely...</span>
                  ) : deckFileName ? (
                    <span className="text-[11px] text-success">Attached: {deckFileName}</span>
                  ) : null}
                </div>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                Optional Live Session Date &amp; Time
                <input
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="lime" disabled={saving}>
                  {saving ? "Publishing..." : "Publish Pitch"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Tabs & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          {(
            [
              { id: "discover", label: "Discover Pitches" },
              { id: "mine", label: "My Pitches" },
              { id: "upcoming", label: "Live & Upcoming" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-lime text-[#071112]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "discover" ? (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pitches..."
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-lime focus:outline-none sm:w-64"
          />
        ) : null}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="glass-card h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : pitches.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" />}
          title={
            tab === "mine"
              ? "You haven't published a pitch yet"
              : tab === "upcoming"
                ? "No upcoming pitch sessions scheduled"
                : "No public pitches yet"
          }
          description="Vestrio never populates fake pitches. Publish your startup pitch to showcase your idea and connect with builders."
          action={
            <Button type="button" variant="lime" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              Create Pitch
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pitches.map((pitch) => {
            const isOwner = pitch.owner_id === currentUserId;
            const isSaved = savedIds.has(pitch.id);
            return (
              <Card key={pitch.id} className="glass-card-interactive">
                <CardContent className="flex h-full flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="lime">{humanizeEnum(pitch.stage)}</Badge>
                      <Badge variant="muted">{pitch.industry}</Badge>
                      <Badge variant="default">{humanizeEnum(pitch.pitch_type)}</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void handleToggleSave(pitch.id)}
                        aria-label={isSaved ? "Remove saved pitch" : "Save pitch"}
                      >
                        <Bookmark className={`h-4 w-4 ${isSaved ? "fill-lime text-lime" : ""}`} />
                      </Button>
                      {isOwner ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDelete(pitch.id)}
                          aria-label="Delete pitch"
                        >
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-lime">
                    {pitch.startup_name}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold">{pitch.title}</h3>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">{pitch.one_liner}</p>

                  {pitch.help_needed ? (
                    <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-3 py-2 text-xs text-[var(--fg)]">
                      <span className="font-semibold text-lime">Looking for:</span> {pitch.help_needed}
                    </p>
                  ) : null}

                  {pitch.scheduled_at ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                      <Calendar className="h-3.5 w-3.5 text-lime" />
                      {new Date(pitch.scheduled_at).toLocaleString()} ({pitch.duration_minutes}m)
                    </p>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[var(--border)]/60 pt-4">
                    {pitch.deck_storage_path ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleOpenUploadedDeck(pitch.id)}
                      >
                        <FileUp className="h-3.5 w-3.5" />
                        Uploaded Deck
                      </Button>
                    ) : null}
                    {pitch.deck_url ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={pitch.deck_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Deck
                        </a>
                      </Button>
                    ) : null}
                    {pitch.video_url ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={pitch.video_url} target="_blank" rel="noopener noreferrer">
                          <Video className="h-3.5 w-3.5" />
                          Demo Video
                        </a>
                      </Button>
                    ) : null}
                    <Button asChild variant="ghost" size="sm" className="ml-auto">
                      <Link href="/meetings">Schedule Pitch Call</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

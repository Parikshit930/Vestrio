"use client";

import * as React from "react";
import { Calendar, Check, Clock, Download, ExternalLink, Plus, Trash2, Video, X } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

interface MeetingItem {
  id: string;
  host_id: string;
  title: string;
  description: string;
  agenda: string;
  meeting_type: string;
  provider: string;
  meeting_url: string | null;
  scheduled_at: string;
  duration_minutes: number;
  timezone: string;
  status: string;
  isHost: boolean;
  myRsvp: string | null;
}

function formatIcsUtc(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function buildGoogleCalendarUrl(m: MeetingItem): string {
  const start = formatIcsUtc(m.scheduled_at);
  const end = formatIcsUtc(new Date(new Date(m.scheduled_at).getTime() + m.duration_minutes * 60_000).toISOString());
  const details = [m.agenda, m.meeting_url ? `Join link: ${m.meeting_url}` : ""].filter(Boolean).join("\n\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: m.title,
    dates: `${start}/${end}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(m: MeetingItem) {
  const start = formatIcsUtc(m.scheduled_at);
  const end = formatIcsUtc(new Date(new Date(m.scheduled_at).getTime() + m.duration_minutes * 60_000).toISOString());
  const desc = [m.agenda, m.meeting_url ? `Join link: ${m.meeting_url}` : ""].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vestrio//Meetings//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${m.id}@vestrio`,
    `DTSTAMP:${formatIcsUtc(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(m.title)}`,
    desc ? `DESCRIPTION:${escapeIcsText(desc)}` : "",
    m.meeting_url ? `URL:${m.meeting_url}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `${m.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || "vestrio-meeting"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

type MeetingTab = "upcoming" | "past" | "invitations";

export function MeetingsView() {
  const [tab, setTab] = React.useState<MeetingTab>("upcoming");
  const [meetings, setMeetings] = React.useState<MeetingItem[]>([]);
  const [nowMs, setNowMs] = React.useState<number>(0);
  const [loading, setLoading] = React.useState(true);
  const [showCreate, setShowCreate] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [meetingType, setMeetingType] = React.useState<"team" | "pitch" | "co_founder" | "interview">("team");
  const [provider, setProvider] = React.useState<"google_meet" | "zoom" | "jitsi" | "teams" | "external_link">("google_meet");
  const [meetingUrl, setMeetingUrl] = React.useState("");
  const [scheduledLocal, setScheduledLocal] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState(30);
  const [agenda, setAgenda] = React.useState("");

  const fetchMeetings = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/meetings");
      const json = (await res.json()) as { ok?: boolean; data?: MeetingItem[] };
      if (json.ok && Array.isArray(json.data)) {
        setMeetings(json.data);
        setNowMs(Date.now());
      }
    } catch {
      toast.error("Could not load meetings.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/v1/meetings")
      .then((res) => res.json())
      .then((json: { ok?: boolean; data?: MeetingItem[] }) => {
        if (!active) return;
        if (json.ok && Array.isArray(json.data)) {
          setMeetings(json.data);
          setNowMs(Date.now());
        }
      })
      .catch(() => {
        if (active) toast.error("Could not load meetings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || !scheduledLocal) {
      toast.error("Please enter a title and date/time.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          meetingType,
          provider,
          meetingUrl: meetingUrl.trim() || null,
          scheduledAt: new Date(scheduledLocal).toISOString(),
          durationMinutes: Number(durationMinutes) || 30,
          agenda: agenda.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not schedule meeting.");
        return;
      }

      toast.success("Meeting scheduled.");
      setShowCreate(false);
      setTitle("");
      setMeetingUrl("");
      setScheduledLocal("");
      setAgenda("");
      void fetchMeetings();
    } catch {
      toast.error("Network error while scheduling meeting.");
    } finally {
      setSaving(false);
    }
  };

  const handleRsvp = async (id: string, rsvpStatus: "accepted" | "declined") => {
    const res = await fetch(`/api/v1/meetings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rsvpStatus }),
    });
    if (res.ok) {
      toast.success(rsvpStatus === "accepted" ? "Invitation accepted." : "Invitation declined.");
      void fetchMeetings();
    } else {
      toast.error("Could not update RSVP.");
    }
  };

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/v1/meetings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    if (res.ok) {
      toast.success("Meeting cancelled.");
      void fetchMeetings();
    } else {
      toast.error("Could not cancel meeting.");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/meetings/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMeetings((prev) => prev.filter((m) => m.id !== id));
      toast.success("Meeting deleted.");
    }
  };

  const filtered = meetings.filter((m) => {
    const ts = new Date(m.scheduled_at).getTime();
    if (tab === "invitations") return !m.isHost && m.myRsvp === "invited";
    if (tab === "past") return ts < nowMs || m.status === "completed" || m.status === "cancelled";
    return ts >= nowMs && m.status !== "cancelled" && m.status !== "completed";
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Collaboration
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Meetings</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Private team calls &amp; pitch sessions using verified conferencing links (Google Meet, Zoom, Jitsi, Teams).
          </p>
        </div>
        <Button type="button" variant="lime" size="sm" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showCreate ? "Close Form" : "Schedule Meeting"}
        </Button>
      </div>

      {showCreate ? (
        <Card className="glass-card">
          <CardContent className="p-6">
            <h2 className="font-display text-lg font-semibold">Schedule a Meeting</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Paste your Google Meet / Zoom / Jitsi / Teams link — meetings stay private to invited participants only.
              (Automatic Google Calendar creation is not connected yet.)
            </p>
            <form onSubmit={handleSchedule} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                Meeting Title *
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="e.g. Co-founder Intro / Weekly Sprint Sync"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Meeting Type
                <select
                  value={meetingType}
                  onChange={(e) =>
                    setMeetingType(e.target.value as "team" | "pitch" | "co_founder" | "interview")
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                >
                  <option value="team">Team Sync</option>
                  <option value="pitch">Pitch Session</option>
                  <option value="co_founder">Co-founder Intro</option>
                  <option value="interview">Application Call</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Provider
                <select
                  value={provider}
                  onChange={(e) =>
                    setProvider(
                      e.target.value as "google_meet" | "zoom" | "jitsi" | "teams" | "external_link",
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                >
                  <option value="google_meet">Google Meet</option>
                  <option value="zoom">Zoom</option>
                  <option value="jitsi">Jitsi</option>
                  <option value="teams">Microsoft Teams</option>
                  <option value="external_link">Other https:// link</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Date &amp; Time *
                <input
                  required
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)]">
                Duration (minutes)
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                Meeting Link (https:// — optional)
                <input
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                  placeholder="https://meet.google.com/..."
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--muted)] sm:col-span-2">
                Agenda
                <textarea
                  rows={2}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3 text-sm text-[var(--fg)] focus:border-lime focus:outline-none"
                />
              </label>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="lime" disabled={saving}>
                  {saving ? "Scheduling..." : "Save Meeting"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
        {(
          [
            { id: "upcoming", label: "Upcoming" },
            { id: "past", label: "Past" },
            { id: "invitations", label: "Invitations" },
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

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="glass-card h-28 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Video className="h-6 w-6" />}
          title={
            tab === "invitations"
              ? "No pending invitations"
              : tab === "past"
                ? "No past meetings recorded"
                : "No upcoming meetings scheduled"
          }
          description="Schedule a private call with your team, co-founders, or pitch attendees."
          action={
            <Button type="button" variant="lime" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              Schedule Meeting
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <Card key={m.id} className="glass-card">
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="lime">{humanizeEnum(m.meeting_type)}</Badge>
                    <Badge variant="muted">{humanizeEnum(m.provider)}</Badge>
                    {m.status === "cancelled" ? <Badge variant="danger">Cancelled</Badge> : null}
                    {m.isHost ? <Badge variant="default">Host</Badge> : null}
                  </div>
                  <h3 className="font-display text-lg font-bold">{m.title}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-lime" />
                      {new Date(m.scheduled_at).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-lime" />
                      {m.duration_minutes} min
                    </span>
                  </div>
                  {m.agenda ? <p className="text-xs text-[var(--muted)]">{m.agenda}</p> : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {m.meeting_url && m.status !== "cancelled" ? (
                    <Button asChild variant="lime" size="sm">
                      <a href={m.meeting_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Join
                      </a>
                    </Button>
                  ) : null}

                  {m.status !== "cancelled" ? (
                    <>
                      <Button asChild variant="outline" size="sm" title="Add to Google Calendar">
                        <a href={buildGoogleCalendarUrl(m)} target="_blank" rel="noopener noreferrer">
                          <Calendar className="h-3.5 w-3.5" />
                          Google Cal
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Download .ics calendar invite"
                        title="Download .ics invite"
                        onClick={() => downloadIcsFile(m)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </>
                  ) : null}

                  {!m.isHost && m.myRsvp === "invited" ? (
                    <>
                      <Button type="button" variant="outline" size="sm" onClick={() => void handleRsvp(m.id, "accepted")}>
                        <Check className="h-3.5 w-3.5 text-success" />
                        Accept
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => void handleRsvp(m.id, "declined")}>
                        Decline
                      </Button>
                    </>
                  ) : null}

                  {m.isHost && m.status !== "cancelled" ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => void handleCancel(m.id)}>
                      Cancel
                    </Button>
                  ) : null}

                  {m.isHost ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Delete meeting"
                      onClick={() => void handleDelete(m.id)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" />
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

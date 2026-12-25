"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Megaphone, Rocket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

interface SavedStartupRow {
  startup_id: string;
  startups?: {
    id: string;
    name: string;
    one_line_idea: string;
    industry: string;
    stage: string;
    compensation_model: string;
  } | null;
}

interface SavedPitchRow {
  id: string;
  startup_name: string;
  title: string;
  one_liner: string;
  industry: string;
  stage: string;
}

interface SavedViewProps {
  initialStartups: SavedStartupRow[];
  initialPitches: SavedPitchRow[];
}

export function SavedView({ initialStartups, initialPitches }: SavedViewProps) {
  const [tab, setTab] = React.useState<"startups" | "pitches">("startups");
  const [startups, setStartups] = React.useState(initialStartups);
  const [pitches, setPitches] = React.useState(initialPitches);

  const removeStartup = async (startupId: string) => {
    const res = await fetch("/api/v1/saved-startups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startupId }),
    });
    if (res.ok) {
      setStartups((prev) => prev.filter((s) => s.startup_id !== startupId));
      toast.success("Startup removed from saved.");
    }
  };

  const removePitch = async (pitchId: string) => {
    const res = await fetch(`/api/v1/pitches/${pitchId}/interest`, { method: "POST" });
    if (res.ok) {
      setPitches((prev) => prev.filter((p) => p.id !== pitchId));
      toast.success("Pitch removed from saved.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
          Bookmarks
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Saved Items</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Quick access to startups and pitches you saved for later review.
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
        <button
          type="button"
          onClick={() => setTab("startups")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === "startups" ? "bg-lime text-[#071112]" : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Rocket className="h-3.5 w-3.5" />
          Startups ({startups.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("pitches")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === "pitches" ? "bg-lime text-[#071112]" : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          Pitches ({pitches.length})
        </button>
      </div>

      {tab === "startups" ? (
        startups.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title="No saved startups yet"
            description="Bookmark promising startups from Explore to track them here."
            action={
              <Button asChild variant="lime">
                <Link href="/explore">Explore Startups</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {startups.map((item) => {
              const s = item.startups;
              if (!s) return null;
              return (
                <Card key={item.startup_id} className="glass-card">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="lime">{humanizeEnum(s.stage)}</Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove saved startup"
                        onClick={() => void removeStartup(item.startup_id)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold">{s.name}</h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">{s.one_line_idea}</p>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <span className="text-xs text-[var(--muted)]">{s.industry}</span>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/startups/${s.id}`}>
                          View
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : pitches.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved pitches yet"
          description="Save pitches from the Pitch Centre to follow up with founders."
          action={
            <Button asChild variant="lime">
              <Link href="/pitching">Browse Pitches</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pitches.map((p) => (
            <Card key={p.id} className="glass-card">
              <CardContent className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="lime">{humanizeEnum(p.stage)}</Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove saved pitch"
                    onClick={() => void removePitch(p.id)}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
                <p className="mt-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-lime">
                  {p.startup_name}
                </p>
                <h3 className="font-display text-lg font-bold">{p.title}</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">{p.one_liner}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { MatchBreakdown } from "@/lib/matching/engine";
import { humanizeEnum } from "@/lib/utils/format";

interface StartupMatchItem {
  startup: {
    id: string;
    name: string;
    one_line_idea: string;
    industry: string;
    stage: string;
    work_arrangement: string;
    compensation_model: string;
  };
  match: MatchBreakdown;
}

export function MatchesView() {
  const [items, setItems] = React.useState<StartupMatchItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/v1/matches?mode=startups")
      .then((res) => res.json())
      .then((json) => {
        if (!json.ok) setError(json?.error?.message || "Could not load matches.");
        else setItems(json.data || []);
      })
      .catch(() => setError("Network error loading match recommendations."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[var(--muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-lime" />
        Computing explainable compatibility scores...
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={<AlertCircle className="h-6 w-6 text-danger" />}
        title="Unable to load matches"
        description={error}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles className="h-6 w-6" />}
        title="No startup matches available yet"
        description="Once founders publish startups matching your visibility, our deterministic matching engine will rank them here with full score explanations."
        action={
          <Button asChild variant="lime">
            <Link href="/startups/new">Publish a Startup</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-4 text-xs text-[var(--muted)]">
        <strong className="text-[var(--fg)]">Algorithm:</strong> deterministic-v1 · Transparent
        weighted scoring (skills 40%, availability 18%, industry 14%, work mode 10%, compensation
        10%, experience 8%). Never uses sensitive attributes and never guarantees team success.
      </div>

      {items.map(({ startup, match }) => (
        <Card key={startup.id} className="transition-colors hover:border-lime/40">
          <CardContent className="p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
                  <Badge variant="muted">{startup.industry}</Badge>
                  <Badge variant="default">{humanizeEnum(startup.work_arrangement)}</Badge>
                  <Badge variant="default">{humanizeEnum(startup.compensation_model)}</Badge>
                </div>
                <h2 className="font-display text-xl font-semibold">{startup.name}</h2>
                <p className="text-sm text-[var(--muted)]">{startup.one_line_idea}</p>

                <ul className="space-y-1.5 text-xs text-[var(--muted)]">
                  {match.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {match.matchingSkills.map((s) => (
                    <Badge key={s} variant="success">Match: {s}</Badge>
                  ))}
                  {match.missingSkills.slice(0, 4).map((s) => (
                    <Badge key={s} variant="muted">Gap: {s}</Badge>
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-[var(--border)] pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                <div className="text-left lg:text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                    Compatibility
                  </p>
                  <p className="font-display text-3xl font-bold text-lime">{Math.round(match.score)}%</p>
                </div>
                <Button asChild variant="lime" size="sm">
                  <Link href={`/startups/${startup.id}`}>
                    View Startup
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

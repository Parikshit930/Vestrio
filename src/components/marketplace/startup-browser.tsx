"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Rocket, Clock, MapPin, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { INDUSTRIES } from "@/lib/validations/schemas";
import { humanizeEnum } from "@/lib/utils/format";
import type { StartupRow } from "@/lib/supabase/types";

interface StartupBrowserProps {
  initialStartups: StartupRow[];
  isAuthenticated: boolean;
  configured: boolean;
}

export function StartupBrowser({ initialStartups, isAuthenticated, configured }: StartupBrowserProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [industry, setIndustry] = React.useState("");
  const [stage, setStage] = React.useState("");
  const [workMode, setWorkMode] = React.useState("");
  const [compensation, setCompensation] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialStartups.filter((s) => {
      if (industry && s.industry !== industry) return false;
      if (stage && s.stage !== stage) return false;
      if (workMode && s.work_arrangement !== workMode) return false;
      if (compensation && s.compensation_model !== compensation) return false;
      if (q) {
        const hay = `${s.name} ${s.one_line_idea} ${s.industry} ${(s.required_skills ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialStartups, query, industry, stage, workMode, compensation]);

  const hasFilters = Boolean(query || industry || stage || workMode || compensation);

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search startups, ideas, or skills..."
                className="pl-10"
                aria-label="Search startups"
              />
            </div>

            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              aria-label="Filter by industry"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="">All industries</option>
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>

            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              aria-label="Filter by stage"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="">All stages</option>
              <option value="idea">Idea</option>
              <option value="validation">Validation</option>
              <option value="prototype">Prototype</option>
              <option value="mvp">MVP</option>
              <option value="early_traction">Early Traction</option>
              <option value="growth">Growth</option>
            </select>

            <select
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              aria-label="Filter by compensation"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
            >
              <option value="">All compensation</option>
              <option value="equity">Equity</option>
              <option value="hybrid_paid_equity">Paid + Equity</option>
              <option value="paid">Paid</option>
              <option value="stipend">Stipend</option>
              <option value="volunteer">Volunteer</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {(["remote", "hybrid", "onsite", "flexible"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWorkMode(workMode === mode ? "" : mode)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    workMode === mode
                      ? "border-lime bg-lime/15 text-lime"
                      : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {humanizeEnum(mode)}
                </button>
              ))}
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setIndustry("");
                  setStage("");
                  setWorkMode("");
                  setCompensation("");
                }}
                className="text-xs font-medium text-lime hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {!configured ? (
        <EmptyState
          icon={<Rocket className="h-6 w-6" />}
          title="Connect Supabase to browse live startups"
          description="No placeholder or dummy listings are shown on Vestrio. Once Supabase environment variables are configured, published founder listings appear here automatically."
          action={
            <Button variant="outline" onClick={() => router.push("/help")}>
              Setup documentation
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Rocket className="h-6 w-6" />}
          title={hasFilters ? "No startups match those filters" : "No startups published yet"}
          description={
            hasFilters
              ? "Try broadening your search criteria or clearing active filters."
              : "Be the first founder to publish a real startup opportunity on Vestrio and start recruiting your team."
          }
          action={
            <Button asChild variant="lime">
              <Link href={isAuthenticated ? "/startups/new" : "/login"}>
                Publish a Startup
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((startup) => (
            <Link key={startup.id} href={`/startups/${startup.id}`} className="group">
              <Card className="h-full transition-all hover:border-lime/50 hover:-translate-y-0.5">
                <CardContent className="flex h-full flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
                    <Badge variant="muted">{startup.industry}</Badge>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-semibold group-hover:text-lime transition-colors">
                    {startup.name}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">
                    {startup.one_line_idea}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(startup.required_skills ?? []).slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-xs"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-4 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {humanizeEnum(startup.work_arrangement)}
                    </span>
                    {startup.expected_hours_per_week ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {startup.expected_hours_per_week}h/wk
                      </span>
                    ) : null}
                    <span className="font-medium text-[var(--fg)]">
                      {humanizeEnum(startup.compensation_model)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

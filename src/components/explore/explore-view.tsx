"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Rocket, Search, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

type ExploreTab = "startups" | "people" | "opportunities";

interface StartupCardRow {
  id: string;
  name: string;
  one_line_idea: string;
  industry: string;
  stage: string;
  required_skills: string[];
  work_arrangement: string;
  compensation_model: string;
}

interface BuilderCardRow {
  id: string;
  full_name: string;
  username: string | null;
  headline: string;
  intent: string | null;
  experience_level: string | null;
  availability_hours_per_week: number | null;
  work_arrangement: string | null;
}

interface OpportunityRow {
  id: string;
  startup_id: string;
  title: string;
  role_type: string;
  required_skills: string[];
  compensation_model: string;
  expected_hours_per_week: number | null;
  openings_count: number;
  startups?: { name?: string; industry?: string; stage?: string; work_arrangement?: string } | null;
}

export function ExploreView() {
  const [tab, setTab] = React.useState<ExploreTab>("startups");
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [startups, setStartups] = React.useState<StartupCardRow[]>([]);
  const [people, setPeople] = React.useState<BuilderCardRow[]>([]);
  const [opportunities, setOpportunities] = React.useState<OpportunityRow[]>([]);

  React.useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());

        if (tab === "startups") {
          const res = await fetch(`/api/v1/startups?${params.toString()}`);
          const json = (await res.json()) as { ok?: boolean; data?: StartupCardRow[] };
          if (active) setStartups(json.ok && Array.isArray(json.data) ? json.data : []);
        } else if (tab === "people") {
          const res = await fetch(`/api/v1/builders?${params.toString()}`);
          const json = (await res.json()) as { ok?: boolean; data?: BuilderCardRow[] };
          if (active) setPeople(json.ok && Array.isArray(json.data) ? json.data : []);
        } else {
          const res = await fetch("/api/v1/opportunities");
          const json = (await res.json()) as { ok?: boolean; data?: OpportunityRow[] };
          if (active) {
            const list = json.ok && Array.isArray(json.data) ? json.data : [];
            const term = query.trim().toLowerCase();
            setOpportunities(
              term
                ? list.filter(
                    (o) =>
                      o.title.toLowerCase().includes(term) ||
                      (o.startups?.name || "").toLowerCase().includes(term) ||
                      (o.required_skills || []).some((s) => s.toLowerCase().includes(term)),
                  )
                : list,
            );
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }, query ? 260 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tab, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Discovery
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Explore Vestrio</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Discover real startups, founders, builders, and open roles in one place.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab}...`}
            aria-label="Global explore search"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-lime focus:outline-none"
          />
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
        {(
          [
            { id: "startups", label: "Startups", icon: Rocket },
            { id: "people", label: "People", icon: Users },
            { id: "opportunities", label: "Opportunities", icon: Briefcase },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-lime text-[#071112]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="glass-card h-40 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : tab === "startups" ? (
        startups.length === 0 ? (
          <EmptyState
            icon={<Rocket className="h-6 w-6" />}
            title="No startups match your search"
            description="Publish your startup idea to be discovered by builders and co-founders."
            action={
              <Button asChild variant="lime">
                <Link href="/startups/new">Add Startup</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {startups.map((s) => (
              <Link key={s.id} href={`/startups/${s.id}`} className="group">
                <Card className="glass-card-interactive h-full">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="lime">{humanizeEnum(s.stage)}</Badge>
                      <Badge variant="muted">{s.industry}</Badge>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold group-hover:text-lime transition-colors">
                      {s.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[var(--muted)]">{s.one_line_idea}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(s.required_skills ?? []).slice(0, 3).map((sk) => (
                        <span key={sk} className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px]">
                          {sk}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-4 text-xs text-[var(--muted)]">
                      <span>{humanizeEnum(s.work_arrangement)}</span>
                      <span>{humanizeEnum(s.compensation_model)}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )
      ) : tab === "people" ? (
        people.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No discoverable profiles match"
            description="Only members who choose Public or Members-only visibility appear here."
            action={
              <Button asChild variant="outline">
                <Link href="/builders">Open Builders Directory</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {people.map((p) => (
              <Card key={p.id} className="glass-card-interactive">
                <CardContent className="flex h-full flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="lime">{p.intent ? humanizeEnum(p.intent) : "Member"}</Badge>
                    {p.experience_level ? (
                      <Badge variant="muted">{humanizeEnum(p.experience_level)}</Badge>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold">
                    {p.full_name || p.username || "Vestrio Member"}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
                    {p.headline || "Builder on Vestrio"}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-4 text-xs text-[var(--muted)]">
                    <span>
                      {p.availability_hours_per_week ? `${p.availability_hours_per_week} hrs/wk` : "Flexible"}
                    </span>
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/people/${p.id}`}>View Profile</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : opportunities.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No open roles posted yet"
          description="When founders open roles on published startups, they appear here for builders to apply."
          action={
            <Button asChild variant="lime">
              <Link href="/startups/new">Post a Role via Startup</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {opportunities.map((o) => (
            <Card key={o.id} className="glass-card-interactive">
              <CardContent className="flex h-full flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="lime">{humanizeEnum(o.role_type)}</Badge>
                  <Badge variant="muted">{humanizeEnum(o.compensation_model)}</Badge>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold">{o.title}</h3>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {o.startups?.name || "Startup"} · {o.startups?.industry || "Tech"}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(o.required_skills ?? []).slice(0, 4).map((sk) => (
                    <span key={sk} className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px]">
                      {sk}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="text-xs text-[var(--muted)]">
                    {o.expected_hours_per_week ? `${o.expected_hours_per_week} hrs/wk` : "Flexible commitment"}
                  </span>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/startups/${o.startup_id}`}>
                      View &amp; Apply
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

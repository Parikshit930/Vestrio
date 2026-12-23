"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Users, UserPlus, MessageSquare, Clock, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getInitials, humanizeEnum } from "@/lib/utils/format";

export interface PublicBuilder {
  id: string;
  username: string | null;
  full_name: string;
  headline: string;
  bio: string;
  intent: string | null;
  experience_level: string | null;
  preferred_industries: string[];
  availability_hours_per_week: number | null;
  work_arrangement: string | null;
  compensation_preference: string | null;
  city_region: string | null;
}

interface BuilderBrowserProps {
  builders: PublicBuilder[];
  currentUserId: string | null;
  configured: boolean;
}

export function BuilderBrowser({ builders, currentUserId, configured }: BuilderBrowserProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [intent, setIntent] = React.useState("");
  const [experience, setExperience] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return builders.filter((b) => {
      if (intent && b.intent !== intent) return false;
      if (experience && b.experience_level !== experience) return false;
      if (q) {
        const hay = `${b.full_name} ${b.headline} ${b.bio} ${(b.preferred_industries ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [builders, query, intent, experience]);

  const sendConnect = async (recipientId: string) => {
    if (!currentUserId) {
      router.push("/login?next=/builders");
      return;
    }
    setBusyId(recipientId);
    try {
      const res = await fetch("/api/v1/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId, requestType: "connection", message: "" }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not send request.");
        return;
      }
      toast.success("Connection request sent!");
    } finally {
      setBusyId(null);
    }
  };

  const startMessage = async (recipientId: string) => {
    if (!currentUserId) {
      router.push("/login?next=/builders");
      return;
    }
    setBusyId(recipientId);
    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json?.error?.message || "Could not start conversation.");
        return;
      }
      router.push(`/messages?c=${json.data.id}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-4 sm:p-5">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search builders, headlines, or industries..."
              className="pl-10"
              aria-label="Search builders"
            />
          </div>
          <select
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            aria-label="Filter by intent"
            className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
          >
            <option value="">All roles</option>
            <option value="founder">Founders</option>
            <option value="builder">Builders</option>
            <option value="both">Both</option>
          </select>
          <select
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            aria-label="Filter by experience"
            className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
          >
            <option value="">All experience</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="lead">Lead</option>
            <option value="executive">Executive</option>
          </select>
        </CardContent>
      </Card>

      {!configured ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Connect Supabase to discover real builders"
          description="Vestrio never populates fake profiles. Configure Supabase to view members who opt into public or member discovery."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No discoverable builders yet"
          description="Builders appear here once real members complete onboarding and enable public or members-only profile visibility."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((builder) => {
            const isSelf = currentUserId === builder.id;
            return (
              <Card key={builder.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] font-display text-sm font-bold text-lime">
                      {getInitials(builder.full_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-base font-semibold">
                        {builder.full_name || "Vestrio Member"}
                      </h2>
                      <p className="truncate text-xs text-[var(--muted)]">
                        @{builder.username || "member"}
                      </p>
                    </div>
                    {builder.intent ? (
                      <Badge variant="lime">{humanizeEnum(builder.intent)}</Badge>
                    ) : null}
                  </div>

                  <p className="mt-4 text-sm font-medium text-[var(--fg)]">
                    {builder.headline || "Startup collaborator"}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                    {builder.bio || "No introduction added yet."}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(builder.preferred_industries ?? []).slice(0, 3).map((ind) => (
                      <Badge key={ind} variant="muted">{ind}</Badge>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                    {builder.availability_hours_per_week ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {builder.availability_hours_per_week}h/wk
                      </span>
                    ) : null}
                    {builder.city_region ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {builder.city_region}
                      </span>
                    ) : null}
                  </div>

                  {!isSelf ? (
                    <div className="mt-auto flex gap-2 pt-5">
                      <Button
                        variant="lime"
                        size="sm"
                        className="flex-1"
                        disabled={busyId === builder.id}
                        onClick={() => sendConnect(builder.id)}
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Connect
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === builder.id}
                        onClick={() => startMessage(builder.id)}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-auto pt-5">
                      <Badge variant="muted">This is your profile</Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

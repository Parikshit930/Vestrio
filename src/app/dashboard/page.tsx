import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Compass,
  FileText,
  Megaphone,
  MessageSquare,
  Plus,
  Rocket,
  Sparkles,
  UserPlus,
  Video,
} from "lucide-react";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { humanizeEnum } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();

  let myStartups: Array<{ id: string; name: string; status: string; stage: string; industry: string }> = [];
  let myApplicationsCount = 0;
  let pendingConnectionsCount = 0;
  let myWorkspacesCount = 0;

  if (supabase && session) {
    const [
      { data: startupsData },
      { count: appCount },
      { count: connCount },
      { count: wsCount },
    ] = await Promise.all([
      supabase
        .from("startups")
        .select("id, name, status, stage, industry")
        .eq("owner_id", session.userId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("applications")
        .select("*", { count: "exact", head: true })
        .eq("applicant_id", session.userId),
      supabase
        .from("connection_requests")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", session.userId)
        .eq("status", "pending"),
      supabase
        .from("workspace_members")
        .select("*", { count: "exact", head: true })
        .eq("user_id", session.userId),
    ]);

    myStartups = startupsData ?? [];
    myApplicationsCount = appCount ?? 0;
    pendingConnectionsCount = connCount ?? 0;
    myWorkspacesCount = wsCount ?? 0;
  }

  const completion = session?.profile?.profile_completion_pct ?? 0;

  return (
    <ProtectedLayout>
      <div className="space-y-8">
        {/* Welcome */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Overview
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
              Welcome back{session?.profile?.full_name ? `, ${session.profile.full_name.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Manage your startups, matches, connections, and active team workspaces.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/matches">
                <Sparkles className="h-4 w-4 text-lime" />
                View Matches
              </Link>
            </Button>
            <Button asChild variant="lime" size="sm">
              <Link href="/startups/new">
                <Plus className="h-4 w-4" />
                Publish Startup
              </Link>
            </Button>
          </div>
        </div>

        {/* Profile completion */}
        {completion < 100 ? (
          <div className="flex flex-col gap-4 rounded-2xl bg-lime/8 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <p className="font-display text-sm font-semibold">
                Profile completion · <span className="text-lime">{completion}%</span>
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Add skills, availability, and industries for sharper matches.
              </p>
              <div className="mt-3 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-lime transition-all"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>
            <Button asChild variant="lime" size="sm">
              <Link href="/settings">Complete Profile</Link>
            </Button>
          </div>
        ) : null}

        {/* Clean 1-row quick action strip */}
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/explore", label: "Explore", icon: Compass },
            { href: "/messages", label: "Open Chat", icon: MessageSquare },
            { href: "/pitching", label: "Pitching", icon: Megaphone },
            { href: "/meetings", label: "Meetings", icon: Video },
            { href: "/workspaces", label: "My Teams", icon: Briefcase },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-solid)] px-4 py-2 text-xs font-semibold text-[var(--fg)] border border-[var(--border)] transition-colors hover:border-lime/40 hover:text-lime"
              >
                <Icon className="h-3.5 w-3.5 text-lime" />
                {action.label}
              </Link>
            );
          })}
        </div>

        {/* Clean minimal KPI strip (100% live counts from database) */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Your Startups", value: myStartups.length, href: "/startups/new", icon: Rocket },
            { label: "Applications Sent", value: myApplicationsCount, href: "/applications", icon: FileText },
            { label: "Pending Requests", value: pendingConnectionsCount, href: "/connections", icon: UserPlus },
            { label: "Active Teams", value: myWorkspacesCount, href: "/workspaces", icon: Briefcase },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] p-5 transition-colors hover:border-lime/35"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[var(--muted)]">{stat.label}</p>
                  <Icon className="h-4 w-4 text-lime/80 transition-transform group-hover:scale-110" />
                </div>
                <p className="mt-2 font-display text-3xl font-bold tracking-tight">{stat.value}</p>
              </Link>
            );
          })}
        </div>

        {/* My startups list */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Your Startups</CardTitle>
              <CardDescription>Draft and published ideas owned by your account.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/startups/new">
                <Plus className="h-3.5 w-3.5" />
                Create
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {myStartups.length === 0 ? (
              <EmptyState
                icon={<Rocket className="h-5 w-5" />}
                title="No startups yet"
                description="Have a startup idea? Create a listing with private confidential details and recruit builders."
                action={
                  <Button asChild variant="lime" size="sm">
                    <Link href="/startups/new">Create your first startup</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {myStartups.map((st) => (
                  <Link
                    key={st.id}
                    href={`/startups/${st.id}`}
                    className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-lime"
                  >
                    <div>
                      <p className="font-display text-base font-semibold">{st.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {st.industry} · {humanizeEnum(st.stage)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={st.status === "published" ? "success" : "muted"}>
                        {humanizeEnum(st.status)}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <div className="grid gap-3 md:grid-cols-2">
          <Link
            href="/explore"
            className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] p-5 transition-colors hover:border-lime/35"
          >
            <div>
              <h3 className="font-display text-base font-semibold">Discover Startups &amp; People</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Browse real startups, builders, and open positions.
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-lime" />
          </Link>
          <Link
            href="/messages"
            className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] p-5 transition-colors hover:border-lime/35"
          >
            <div>
              <h3 className="font-display text-base font-semibold">Open Encrypted Chat</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Join the Community Lounge or message your team privately.
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-lime" />
          </Link>
        </div>
      </div>
    </ProtectedLayout>
  );
}

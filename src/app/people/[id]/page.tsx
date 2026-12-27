import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, Clock, ExternalLink, MapPin } from "lucide-react";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { ProfileActions } from "@/components/people/profile-actions";
import { Badge } from "@/components/ui/badge";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/api/response";
import { getInitials, humanizeEnum } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Profile",
  description: "View a Vestrio founder or builder profile.",
};

export default async function PersonProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) notFound();

  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();
  if (!supabase) notFound();

  const [{ data: profile }, { data: skillsData }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, username, full_name, avatar_url, headline, bio, intent, experience_level, portfolio_url, github_url, linkedin_url, interests, preferred_industries, availability_hours_per_week, preferred_timezone, work_arrangement, compensation_preference, city_region, visibility",
      )
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("user_skills")
      .select("skills(name, category)")
      .eq("user_id", id),
  ]);

  if (!profile) notFound();

  const isMe = session?.userId === profile.id;
  const skillNames = ((skillsData ?? []) as Array<{ skills?: { name?: string } | Array<{ name?: string }> | null }>)
    .map((row) => (Array.isArray(row.skills) ? row.skills[0]?.name : row.skills?.name))
    .filter((n): n is string => Boolean(n));

  return (
    <ProtectedLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/workspaces"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Teams
        </Link>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-lime/15 font-display text-xl font-bold text-lime">
                {getInitials(profile.full_name || profile.username)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold">
                    {profile.full_name || profile.username || "Vestrio Member"}
                  </h1>
                  {profile.intent ? (
                    <Badge variant="lime">{humanizeEnum(profile.intent)}</Badge>
                  ) : null}
                </div>
                {profile.username ? (
                  <p className="text-xs text-[var(--muted)]">@{profile.username}</p>
                ) : null}
                {profile.headline ? (
                  <p className="mt-2 text-sm text-[var(--fg)]/90">{profile.headline}</p>
                ) : null}
              </div>
            </div>

            {!isMe ? <ProfileActions memberId={profile.id} /> : <Badge variant="muted">You</Badge>}
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-y border-[var(--border)]/70 py-4 text-xs text-[var(--muted)]">
            {profile.experience_level ? (
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-lime" />
                {humanizeEnum(profile.experience_level)}
              </span>
            ) : null}
            {profile.availability_hours_per_week ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-lime" />
                {profile.availability_hours_per_week} hrs/week
              </span>
            ) : null}
            {profile.work_arrangement ? (
              <span>{humanizeEnum(profile.work_arrangement)}</span>
            ) : null}
            {profile.city_region ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-lime" />
                {profile.city_region}
              </span>
            ) : null}
            {profile.compensation_preference ? (
              <span>{humanizeEnum(profile.compensation_preference)}</span>
            ) : null}
          </div>

          {profile.bio ? (
            <div className="mt-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-lime">
                About
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted)]">
                {profile.bio}
              </p>
            </div>
          ) : null}

          {skillNames.length > 0 ? (
            <div className="mt-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-lime">
                Skills
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {skillNames.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--fg)]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {profile.preferred_industries?.length ? (
            <div className="mt-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-lime">
                Industries
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {profile.preferred_industries.map((ind: string) => (
                  <Badge key={ind} variant="muted">
                    {ind}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {profile.portfolio_url || profile.github_url || profile.linkedin_url ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)]/70 pt-5">
              {profile.portfolio_url ? (
                <a
                  href={profile.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Portfolio
                </a>
              ) : null}
              {profile.github_url ? (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  GitHub
                </a>
              ) : null}
              {profile.linkedin_url ? (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </ProtectedLayout>
  );
}

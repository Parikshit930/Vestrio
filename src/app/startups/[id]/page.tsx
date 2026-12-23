import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Lock, MapPin, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StartupDetailActions } from "@/components/marketplace/startup-detail-actions";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/api/response";
import { formatDate, humanizeEnum } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function StartupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) notFound();

  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();
  if (!supabase) notFound();

  const { data: startup } = await supabase
    .from("startups")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!startup) notFound();

  const isOwner = session?.userId === startup.owner_id;

  const [{ data: privateDetails }, { data: savedRow }] = await Promise.all([
    supabase
      .from("startup_private_details")
      .select("problem_statement, proposed_solution, target_audience, long_term_vision, application_requirements")
      .eq("startup_id", id)
      .maybeSingle(),
    session
      ? supabase
          .from("saved_startups")
          .select("startup_id")
          .eq("user_id", session.userId)
          .eq("startup_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/startups"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to startups
        </Link>

        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
            <Badge variant="default">{startup.industry}</Badge>
            <Badge variant="muted">{humanizeEnum(startup.visibility)}</Badge>
            {isOwner ? <Badge variant="success">You own this listing</Badge> : null}
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {startup.name}
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-[var(--muted)]">
              {startup.one_line_idea}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-lime" />
              {humanizeEnum(startup.work_arrangement)}
              {startup.location_text ? ` · ${startup.location_text}` : ""}
            </span>
            {startup.expected_hours_per_week ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-lime" />
                {startup.expected_hours_per_week} hrs/week
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-lime" />
              {humanizeEnum(startup.compensation_model)}
            </span>
            <span>Posted {formatDate(startup.created_at)}</span>
          </div>

          <StartupDetailActions
            startupId={startup.id}
            isAuthenticated={Boolean(session)}
            isOwner={isOwner}
            initialSaved={Boolean(savedRow)}
          />

          {startup.required_skills && startup.required_skills.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Skills needed</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {startup.required_skills.map((skill: string) => (
                  <Badge key={skill} variant="default">{skill}</Badge>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {privateDetails ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="h-4 w-4 text-lime" />
                  Startup Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 text-sm leading-relaxed">
                {privateDetails.problem_statement ? (
                  <div>
                    <h3 className="font-semibold text-[var(--fg)]">Problem Statement</h3>
                    <p className="mt-1 text-[var(--muted)] whitespace-pre-wrap">
                      {privateDetails.problem_statement}
                    </p>
                  </div>
                ) : null}
                {privateDetails.proposed_solution ? (
                  <div>
                    <h3 className="font-semibold text-[var(--fg)]">Proposed Solution</h3>
                    <p className="mt-1 text-[var(--muted)] whitespace-pre-wrap">
                      {privateDetails.proposed_solution}
                    </p>
                  </div>
                ) : null}
                {privateDetails.target_audience ? (
                  <div>
                    <h3 className="font-semibold text-[var(--fg)]">Target Audience</h3>
                    <p className="mt-1 text-[var(--muted)] whitespace-pre-wrap">
                      {privateDetails.target_audience}
                    </p>
                  </div>
                ) : null}
                {privateDetails.long_term_vision ? (
                  <div>
                    <h3 className="font-semibold text-[var(--fg)]">Long-Term Vision</h3>
                    <p className="mt-1 text-[var(--muted)] whitespace-pre-wrap">
                      {privateDetails.long_term_vision}
                    </p>
                  </div>
                ) : null}
                {privateDetails.application_requirements ? (
                  <div>
                    <h3 className="font-semibold text-[var(--fg)]">Application Requirements</h3>
                    <p className="mt-1 text-[var(--muted)] whitespace-pre-wrap">
                      {privateDetails.application_requirements}
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex items-start gap-3 p-6 text-sm text-[var(--muted)]">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-lime" />
                <div>
                  <p className="font-semibold text-[var(--fg)]">Detailed strategy is private</p>
                  <p className="mt-1">
                    The founder kept confidential problem and solution details restricted to
                    accepted team members. Apply above to introduce yourself.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

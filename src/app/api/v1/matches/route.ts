import { apiError, apiOk, enforceRateLimit, isValidUuid } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { defaultMatchingProvider } from "@/lib/matching/engine";
import { BadRequestError, ForbiddenError, NotFoundError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/**
 * Explainable Deterministic Matching Endpoint.
 * - Mode "startups": recommends published startups matched to the current user's profile.
 * - Mode "builders" (requires ?startupId=... owned by caller): recommends builders for a startup.
 */
export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "matches_get", 45, 60);
    const { supabase, session } = await requireSession();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "startups";

    if (mode === "builders") {
      const startupId = searchParams.get("startupId") || "";
      if (!isValidUuid(startupId)) throw new BadRequestError("Valid startupId is required.");

      const { data: startup, error: sErr } = await supabase
        .from("startups")
        .select("*")
        .eq("id", startupId)
        .is("deleted_at", null)
        .maybeSingle();

      if (sErr) throw mapDatabaseError(sErr);
      if (!startup) throw new NotFoundError("Startup not found.");
      if (startup.owner_id !== session.userId) throw new ForbiddenError();

      const { data: candidates, error: cErr } = await supabase
        .from("profiles")
        .select(
          "id, username, full_name, avatar_url, headline, intent, experience_level, interests, preferred_industries, availability_hours_per_week, work_arrangement, compensation_preference, city_region, user_skills(skills(name))",
        )
        .neq("id", session.userId)
        .eq("onboarding_completed", true)
        .eq("account_status", "active")
        .is("deleted_at", null)
        .limit(100);

      if (cErr) throw mapDatabaseError(cErr);

      const recommendations = (candidates ?? [])
        .map((c) => {
          const skills = (
            (c.user_skills as Array<{ skills: { name: string } | Array<{ name: string }> | null }> | null) ?? []
          )
            .map((us) => (Array.isArray(us.skills) ? us.skills[0]?.name : us.skills?.name))
            .filter((n): n is string => Boolean(n));

          const breakdown = defaultMatchingProvider.compute(
            {
              id: startup.id,
              requiredSkills: startup.required_skills ?? [],
              industry: startup.industry,
              expectedHoursPerWeek: startup.expected_hours_per_week,
              workArrangement: startup.work_arrangement,
              compensationModel: startup.compensation_model,
            },
            {
              id: c.id,
              skills,
              preferredIndustries: c.preferred_industries ?? [],
              interests: c.interests ?? [],
              availabilityHoursPerWeek: c.availability_hours_per_week,
              workArrangement: c.work_arrangement,
              compensationPreference: c.compensation_preference,
              experienceLevel: c.experience_level,
            },
          );

          return {
            builder: {
              id: c.id,
              username: c.username,
              fullName: c.full_name,
              avatarUrl: c.avatar_url,
              headline: c.headline,
              intent: c.intent,
              experienceLevel: c.experience_level,
              availabilityHoursPerWeek: c.availability_hours_per_week,
              cityRegion: c.city_region,
              skills,
            },
            match: breakdown,
          };
        })
        .sort((a, b) => b.match.score - a.match.score)
        .slice(0, 25);

      return apiOk(recommendations, 200, { mode: "builders", algorithm: defaultMatchingProvider.version });
    }

    // Default: recommend published startups for current user
    const { data: userSkills } = await supabase
      .from("user_skills")
      .select("skills(name)")
      .eq("user_id", session.userId);

    const builderSkills = (
      (userSkills as Array<{ skills: { name: string } | Array<{ name: string }> | null }> | null) ?? []
    )
      .map((us) => (Array.isArray(us.skills) ? us.skills[0]?.name : us.skills?.name))
      .filter((n): n is string => Boolean(n));

    const { data: startups, error: stErr } = await supabase
      .from("startups")
      .select("*")
      .eq("status", "published")
      .is("deleted_at", null)
      .neq("owner_id", session.userId)
      .limit(100);

    if (stErr) throw mapDatabaseError(stErr);

    const recommendations = (startups ?? [])
      .map((s) => {
        const breakdown = defaultMatchingProvider.compute(
          {
            id: s.id,
            requiredSkills: s.required_skills ?? [],
            industry: s.industry,
            expectedHoursPerWeek: s.expected_hours_per_week,
            workArrangement: s.work_arrangement,
            compensationModel: s.compensation_model,
          },
          {
            id: session.userId,
            skills: builderSkills,
            preferredIndustries: session.profile?.preferred_industries ?? [],
            interests: session.profile?.interests ?? [],
            availabilityHoursPerWeek: session.profile?.availability_hours_per_week ?? null,
            workArrangement: session.profile?.work_arrangement ?? null,
            compensationPreference: session.profile?.compensation_preference ?? null,
            experienceLevel: session.profile?.experience_level ?? null,
          },
        );
        return { startup: s, match: breakdown };
      })
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 25);

    return apiOk(recommendations, 200, { mode: "startups", algorithm: defaultMatchingProvider.version });
  } catch (err) {
    return apiError(err);
  }
}

import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { onboardingSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "onboarding_post", 20, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 32 * 1024);
    const input = onboardingSchema.parse(raw);

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: input.fullName,
        username: input.username,
        intent: input.intent,
        headline: input.headline,
        bio: input.bio,
        experience_level: input.experienceLevel ?? null,
        portfolio_url: input.portfolioUrl ?? null,
        github_url: input.githubUrl ?? null,
        linkedin_url: input.linkedinUrl ?? null,
        interests: input.interests,
        preferred_industries: input.preferredIndustries,
        availability_hours_per_week: input.availabilityHoursPerWeek ?? null,
        preferred_timezone: input.preferredTimezone,
        work_arrangement: input.workArrangement ?? null,
        compensation_preference: input.compensationPreference ?? null,
        preferred_language: input.preferredLanguage,
        city_region: input.cityRegion ?? null,
        visibility: input.visibility,
        onboarding_completed: true,
      })
      .eq("id", session.userId);

    if (profileError) throw mapDatabaseError(profileError);

    const nowIso = new Date().toISOString();
    const { error: privateError } = await supabase
      .from("profile_private")
      .upsert(
        {
          user_id: session.userId,
          age_18_confirmed: true,
          age_18_confirmed_at: nowIso,
          marketing_opt_in: input.marketingOptIn,
          marketing_opt_in_at: input.marketingOptIn ? nowIso : null,
        },
        { onConflict: "user_id" },
      );

    if (privateError) throw mapDatabaseError(privateError);

    if (input.skillSlugs.length > 0) {
      const { data: matchedSkills } = await supabase
        .from("skills")
        .select("id")
        .in("slug", input.skillSlugs);

      if (matchedSkills && matchedSkills.length > 0) {
        await supabase.from("user_skills").delete().eq("user_id", session.userId);
        await supabase.from("user_skills").insert(
          matchedSkills.map((s, idx) => ({
            user_id: session.userId,
            skill_id: s.id,
            proficiency: 3,
            is_primary: idx < 3,
          })),
        );
      }
    }

    // Ensure default notification preferences exist
    await supabase
      .from("notification_preferences")
      .upsert({ user_id: session.userId }, { onConflict: "user_id" });

    // Record unbundled policy consent records
    const { data: currentPolicies } = await supabase
      .from("policy_versions")
      .select("id, policy_type")
      .eq("is_current", true);

    if (currentPolicies && currentPolicies.length > 0) {
      const consentRows = currentPolicies.map((policy) => ({
        user_id: session.userId,
        policy_version_id: policy.id,
        purpose: policy.policy_type,
        granted: policy.policy_type === "marketing_consent" ? input.marketingOptIn : true,
        source: "web_onboarding",
      }));
      await supabase.from("consent_records").insert(consentRows);
    }

    return apiOk({ onboardingCompleted: true }, 200);
  } catch (err) {
    return apiError(err);
  }
}

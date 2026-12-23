import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { profileUpdateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "me_get", 120, 60);
    const { supabase, session } = await requireSession();

    const [{ data: userSkills }, { data: privateSettings }] = await Promise.all([
      supabase
        .from("user_skills")
        .select("skill_id, proficiency, is_primary, skills(slug, name, category)")
        .eq("user_id", session.userId),
      supabase
        .from("profile_private")
        .select("allow_direct_messages, allow_connection_requests, show_availability_publicly, marketing_opt_in, age_18_confirmed")
        .eq("user_id", session.userId)
        .maybeSingle(),
    ]);

    return apiOk({
      userId: session.userId,
      email: session.email,
      roles: session.roles,
      aal: session.aal,
      profile: session.profile,
      skills: userSkills ?? [],
      privateSettings: privateSettings ?? null,
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await enforceRateLimit(request, "me_patch", 40, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 32 * 1024);
    const input = profileUpdateSchema.parse(raw);

    const updatePayload: Record<string, unknown> = {};
    if (input.fullName !== undefined) updatePayload.full_name = input.fullName;
    if (input.username !== undefined) updatePayload.username = input.username;
    if (input.headline !== undefined) updatePayload.headline = input.headline;
    if (input.bio !== undefined) updatePayload.bio = input.bio;
    if (input.intent !== undefined) updatePayload.intent = input.intent;
    if (input.experienceLevel !== undefined) updatePayload.experience_level = input.experienceLevel;
    if (input.portfolioUrl !== undefined) updatePayload.portfolio_url = input.portfolioUrl;
    if (input.githubUrl !== undefined) updatePayload.github_url = input.githubUrl;
    if (input.linkedinUrl !== undefined) updatePayload.linkedin_url = input.linkedinUrl;
    if (input.interests !== undefined) updatePayload.interests = input.interests;
    if (input.preferredIndustries !== undefined) updatePayload.preferred_industries = input.preferredIndustries;
    if (input.availabilityHoursPerWeek !== undefined) {
      updatePayload.availability_hours_per_week = input.availabilityHoursPerWeek;
    }
    if (input.preferredTimezone !== undefined) updatePayload.preferred_timezone = input.preferredTimezone;
    if (input.workArrangement !== undefined) updatePayload.work_arrangement = input.workArrangement;
    if (input.compensationPreference !== undefined) {
      updatePayload.compensation_preference = input.compensationPreference;
    }
    if (input.preferredLanguage !== undefined) updatePayload.preferred_language = input.preferredLanguage;
    if (input.cityRegion !== undefined) updatePayload.city_region = input.cityRegion;
    if (input.visibility !== undefined) updatePayload.visibility = input.visibility;

    if (Object.keys(updatePayload).length > 0) {
      const { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", session.userId);
      if (error) throw mapDatabaseError(error);
    }

    if (input.skillSlugs !== undefined) {
      const { data: matchedSkills, error: skillLookupError } = await supabase
        .from("skills")
        .select("id, slug")
        .in("slug", input.skillSlugs.length > 0 ? input.skillSlugs : ["__none__"]);
      if (skillLookupError) throw mapDatabaseError(skillLookupError);

      await supabase.from("user_skills").delete().eq("user_id", session.userId);

      if (matchedSkills && matchedSkills.length > 0) {
        const rows = matchedSkills.map((skill, idx) => ({
          user_id: session.userId,
          skill_id: skill.id,
          proficiency: 3,
          is_primary: idx < 3,
        }));
        const { error: insertError } = await supabase.from("user_skills").insert(rows);
        if (insertError) throw mapDatabaseError(insertError);
      }
    }

    const { data: updated, error: fetchError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.userId)
      .single();
    if (fetchError) throw mapDatabaseError(fetchError);

    return apiOk(updated);
  } catch (err) {
    return apiError(err);
  }
}

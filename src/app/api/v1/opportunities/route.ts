import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "opportunities_list", 90, 60);
    const session = await getOptionalSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return apiOk([]);

    const { data, error } = await supabase
      .from("startup_positions")
      .select(
        "id, startup_id, title, role_type, description, required_skills, experience_level, expected_hours_per_week, compensation_model, openings_count, filled_count, is_open, created_at, startups!inner(id, name, industry, stage, work_arrangement, status, visibility)",
      )
      .eq("is_open", true)
      .eq("startups.status", "published")
      .in("startups.visibility", session ? ["public", "members_only"] : ["public"])
      .order("created_at", { ascending: false })
      .limit(60);

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

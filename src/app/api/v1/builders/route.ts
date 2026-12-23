import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ServiceUnavailableError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "builders_list", 90, 60);
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new ServiceUnavailableError("Database is not configured yet.");

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().slice(0, 100) || "";
    const intent = searchParams.get("intent")?.trim().slice(0, 24) || "";
    const experience = searchParams.get("experience")?.trim().slice(0, 24) || "";
    const workArrangement = searchParams.get("workArrangement")?.trim().slice(0, 24) || "";
    const compensation = searchParams.get("compensation")?.trim().slice(0, 32) || "";
    const industry = searchParams.get("industry")?.trim().slice(0, 64) || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 12) || 12));
    const offset = (page - 1) * pageSize;

    // RLS enforces visibility & user_blocks automatically
    let query = supabase
      .from("profiles")
      .select(
        "id, username, full_name, avatar_url, headline, bio, intent, experience_level, portfolio_url, github_url, linkedin_url, interests, preferred_industries, availability_hours_per_week, preferred_timezone, work_arrangement, compensation_preference, preferred_language, city_region, profile_completion_pct, created_at",
        { count: "exact" },
      )
      .is("deleted_at", null)
      .eq("account_status", "active")
      .eq("onboarding_completed", true);

    if (intent) query = query.eq("intent", intent);
    if (experience) query = query.eq("experience_level", experience);
    if (workArrangement) query = query.eq("work_arrangement", workArrangement);
    if (compensation) query = query.eq("compensation_preference", compensation);
    if (industry) query = query.contains("preferred_industries", [industry]);
    if (q) {
      const safeQ = q.replace(/[%_,()]/g, "");
      query = query.or(`full_name.ilike.%${safeQ}%,headline.ilike.%${safeQ}%,bio.ilike.%${safeQ}%`);
    }

    const { data, error, count } = await query
      .order("profile_completion_pct", { ascending: false })
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) throw mapDatabaseError(error);

    return apiOk(data ?? [], 200, {
      page,
      pageSize,
      total: count ?? 0,
      hasMore: offset + pageSize < (count ?? 0),
    });
  } catch (err) {
    return apiError(err);
  }
}

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { StartupRow } from "@/lib/supabase/types";

export async function loadFeaturedStartups(): Promise<StartupRow[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("startups")
    .select(
      "id, owner_id, slug, name, logo_url, one_line_idea, industry, product_category, stage, required_skills, expected_hours_per_week, work_arrangement, location_text, timezone, compensation_model, visibility, is_details_public, status, views_count, created_at, updated_at",
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(6);

  return (data as StartupRow[] | null) ?? [];
}

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LandingContent } from "@/components/marketing/landing-content";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { StartupRow } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();

  let featuredStartups: StartupRow[] = [];
  if (supabase) {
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

    featuredStartups = (data as StartupRow[] | null) ?? [];
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <LandingContent
        isAuthenticated={Boolean(session)}
        featuredStartups={featuredStartups}
      />
      <Footer />
    </div>
  );
}

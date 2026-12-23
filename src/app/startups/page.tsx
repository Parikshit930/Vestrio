import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { StartupBrowser } from "@/components/marketplace/startup-browser";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config/env";
import type { StartupRow } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Explore Startups",
  description: "Discover real early-stage startups recruiting founders and builders on Vestrio.",
};

export const dynamic = "force-dynamic";

export default async function StartupsPage() {
  const session = await getOptionalSession();
  const configured = isSupabaseConfigured();
  let startups: StartupRow[] = [];

  if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("startups")
        .select(
          "id, owner_id, slug, name, logo_url, one_line_idea, industry, product_category, stage, required_skills, expected_hours_per_week, work_arrangement, location_text, timezone, compensation_model, visibility, is_details_public, status, views_count, created_at, updated_at",
        )
        .eq("status", "published")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(60);
      startups = (data as StartupRow[] | null) ?? [];
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Marketplace
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Explore Startups
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Filter live opportunities published directly by real founders.
            </p>
          </div>
          <Button asChild variant="lime">
            <Link href={session ? "/startups/new" : "/login"}>
              <Plus className="h-4 w-4" />
              Publish Startup
            </Link>
          </Button>
        </div>

        <StartupBrowser
          initialStartups={startups}
          isAuthenticated={Boolean(session)}
          configured={configured}
        />
      </main>
      <Footer />
    </div>
  );
}

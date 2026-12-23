import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BuilderBrowser, type PublicBuilder } from "@/components/marketplace/builder-browser";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config/env";

export const metadata: Metadata = {
  title: "Explore Builders",
  description: "Connect with founders, engineers, designers, and marketers building real startups.",
};

export const dynamic = "force-dynamic";

export default async function BuildersPage() {
  const session = await getOptionalSession();
  const configured = isSupabaseConfigured();
  let builders: PublicBuilder[] = [];

  if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("profiles")
        .select(
          "id, username, full_name, headline, bio, intent, experience_level, preferred_industries, availability_hours_per_week, work_arrangement, compensation_preference, city_region",
        )
        .eq("onboarding_completed", true)
        .eq("account_status", "active")
        .is("deleted_at", null)
        .order("profile_completion_pct", { ascending: false })
        .limit(60);
      builders = (data as PublicBuilder[] | null) ?? [];
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Directory
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Explore Builders &amp; Founders
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Profiles shown strictly respect each member&apos;s visibility settings and block lists.
          </p>
        </div>

        <BuilderBrowser
          builders={builders}
          currentUserId={session?.userId ?? null}
          configured={configured}
        />
      </main>
      <Footer />
    </div>
  );
}

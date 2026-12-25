import type { Metadata } from "next";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { SavedView } from "@/components/saved/saved-view";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved",
  description: "Your saved startups and pitches on Vestrio.",
};

export default async function SavedPage() {
  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();

  let savedStartups: Array<{
    startup_id: string;
    startups: {
      id: string;
      name: string;
      one_line_idea: string;
      industry: string;
      stage: string;
      compensation_model: string;
    } | null;
  }> = [];

  let savedPitches: Array<{
    id: string;
    startup_name: string;
    title: string;
    one_liner: string;
    industry: string;
    stage: string;
  }> = [];

  if (supabase && session) {
    const [{ data: ss }, { data: sp }] = await Promise.all([
      supabase
        .from("saved_startups")
        .select(
          "startup_id, startups(id, name, one_line_idea, industry, stage, compensation_model)",
        )
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("pitch_interests")
        .select("pitch_id, pitches(id, startup_name, title, one_liner, industry, stage)")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
    ]);

    savedStartups = ((ss ?? []) as unknown as typeof savedStartups);
    savedPitches = (sp ?? [])
      .map((row) => (row as unknown as { pitches: (typeof savedPitches)[number] | null }).pitches)
      .filter((p): p is (typeof savedPitches)[number] => Boolean(p));
  }

  return (
    <ProtectedLayout>
      <SavedView initialStartups={savedStartups} initialPitches={savedPitches} />
    </ProtectedLayout>
  );
}

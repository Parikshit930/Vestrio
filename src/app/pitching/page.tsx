import type { Metadata } from "next";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { PitchingView } from "@/components/pitching/pitching-view";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pitching",
  description: "Present your startup idea, share decks, and discover community pitches on Vestrio.",
};

export default async function PitchingPage() {
  const session = await getOptionalSession();
  const supabase = await createServerSupabaseClient();

  let savedIds: string[] = [];
  if (supabase && session) {
    const { data } = await supabase
      .from("pitch_interests")
      .select("pitch_id")
      .eq("user_id", session.userId);
    savedIds = (data ?? []).map((row) => row.pitch_id);
  }

  return (
    <ProtectedLayout>
      <PitchingView currentUserId={session?.userId ?? ""} initialSavedIds={savedIds} />
    </ProtectedLayout>
  );
}

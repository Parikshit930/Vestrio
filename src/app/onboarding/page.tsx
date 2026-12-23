import Link from "next/link";
import { redirect } from "next/navigation";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { VestrioLogo } from "@/components/brand/vestrio-logo";
import type { SkillRow } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getOptionalSession();
  if (!session) redirect("/login");
  if (session.profile?.onboarding_completed) redirect("/dashboard");

  const supabase = await createServerSupabaseClient();
  let skills: SkillRow[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("skills")
      .select("id, slug, name, category")
      .eq("is_active", true)
      .order("category")
      .order("name");
    skills = (data as SkillRow[] | null) ?? [];
  }

  const rawBase =
    session.profile?.username ||
    (session.email?.split("@")[0] || "builder")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 22);

  let defaultUsername = rawBase.length >= 3 ? rawBase : `user_${rawBase || "member"}`;

  // Prevent username collisions when multiple users share the same email prefix
  if (supabase && !session.profile?.username) {
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", defaultUsername)
      .neq("id", session.userId)
      .maybeSingle();
    if (existing) {
      defaultUsername = `${defaultUsername.slice(0, 24)}_${session.userId.replace(/-/g, "").slice(0, 5)}`;
    }
  }

  return (
    <div className="min-h-dvh vestrio-grid vestrio-glow px-4 py-10 sm:py-14">
      <div className="mx-auto mb-8 flex max-w-3xl items-center justify-between">
        <Link href="/onboarding" className="focus-visible:rounded-lg">
          <VestrioLogo size="md" />
        </Link>
        <span className="text-xs font-medium text-[var(--muted)]">Guided setup</span>
      </div>
      <OnboardingWizard
        initialName={session.profile?.full_name || ""}
        initialUsername={defaultUsername}
        skills={skills}
      />
    </div>
  );
}

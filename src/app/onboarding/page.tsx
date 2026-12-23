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

  const defaultUsername =
    session.profile?.username ||
    (session.email?.split("@")[0] || "builder")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "_")
      .slice(0, 24);

  return (
    <div className="min-h-dvh vestrio-grid vestrio-glow px-4 py-10 sm:py-14">
      <div className="mx-auto mb-8 flex max-w-3xl items-center justify-between">
        <VestrioLogo size="md" />
        <span className="text-xs font-medium text-[var(--muted)]">Guided setup</span>
      </div>
      <OnboardingWizard
        initialName={session.profile?.full_name || ""}
        initialUsername={defaultUsername.length >= 3 ? defaultUsername : `user_${defaultUsername}`}
        skills={skills}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { StartupEditForm } from "@/components/marketplace/startup-edit-form";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Startup",
};

export default async function EditStartupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) notFound();

  const session = await getOptionalSession();
  if (!session) {
    redirect(`/login?next=/startups/${id}/edit`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) notFound();

  const { data: startup } = await supabase
    .from("startups")
    .select(
      "id, owner_id, name, one_line_idea, industry, product_category, stage, required_skills, expected_hours_per_week, work_arrangement, location_text, compensation_model, visibility, is_details_public, status",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!startup || startup.owner_id !== session.userId) {
    notFound();
  }

  const { data: privateDetails } = await supabase
    .from("startup_private_details")
    .select(
      "problem_statement, proposed_solution, target_audience, long_term_vision, application_requirements",
    )
    .eq("startup_id", id)
    .maybeSingle();

  return (
    <ProtectedLayout>
      <StartupEditForm
        initial={{
          id: startup.id,
          name: startup.name,
          one_line_idea: startup.one_line_idea,
          industry: startup.industry,
          product_category: startup.product_category,
          stage: startup.stage,
          required_skills: startup.required_skills,
          expected_hours_per_week: startup.expected_hours_per_week,
          work_arrangement: startup.work_arrangement,
          location_text: startup.location_text,
          compensation_model: startup.compensation_model,
          visibility: startup.visibility,
          is_details_public: startup.is_details_public,
          status: startup.status,
          problem_statement: privateDetails?.problem_statement ?? "",
          proposed_solution: privateDetails?.proposed_solution ?? "",
          target_audience: privateDetails?.target_audience ?? "",
          long_term_vision: privateDetails?.long_term_vision ?? "",
          application_requirements: privateDetails?.application_requirements ?? "",
        }}
      />
    </ProtectedLayout>
  );
}

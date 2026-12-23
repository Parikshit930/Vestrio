import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { getOptionalSession, requireSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  mapDatabaseError,
} from "@/lib/errors";
import { startupUpdateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "startup_detail", 90, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid startup identifier.");

    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new ServiceUnavailableError("Database is not configured yet.");

    const session = await getOptionalSession();

    const { data: startup, error } = await supabase
      .from("startups")
      .select("*")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (error) throw mapDatabaseError(error);
    if (!startup) throw new NotFoundError("Startup not found.");

    const isOwner = session?.userId === startup.owner_id;

    // RLS enforces access to private details and positions automatically
    const [{ data: privateDetails }, { data: positions }] = await Promise.all([
      supabase
        .from("startup_private_details")
        .select(
          "problem_statement, proposed_solution, target_audience, long_term_vision, application_requirements",
        )
        .eq("startup_id", id)
        .maybeSingle(),
      supabase
        .from("startup_positions")
        .select("*")
        .eq("startup_id", id)
        .order("created_at", { ascending: false }),
    ]);

    return apiOk({
      ...startup,
      isOwner,
      privateDetails: privateDetails ?? null,
      positions: positions ?? [],
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "startup_update", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid startup identifier.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 64 * 1024);
    const input = startupUpdateSchema.parse(raw);

    const { data: existing } = await supabase
      .from("startups")
      .select("owner_id")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Startup not found.");
    if (existing.owner_id !== session.userId) throw new ForbiddenError();

    const updatePayload: Record<string, unknown> = {};
    if (input.name !== undefined) updatePayload.name = input.name;
    if (input.oneLineIdea !== undefined) updatePayload.one_line_idea = input.oneLineIdea;
    if (input.industry !== undefined) updatePayload.industry = input.industry;
    if (input.productCategory !== undefined) updatePayload.product_category = input.productCategory;
    if (input.stage !== undefined) updatePayload.stage = input.stage;
    if (input.requiredSkills !== undefined) updatePayload.required_skills = input.requiredSkills;
    if (input.expectedHoursPerWeek !== undefined) {
      updatePayload.expected_hours_per_week = input.expectedHoursPerWeek;
    }
    if (input.workArrangement !== undefined) updatePayload.work_arrangement = input.workArrangement;
    if (input.locationText !== undefined) updatePayload.location_text = input.locationText;
    if (input.timezone !== undefined) updatePayload.timezone = input.timezone;
    if (input.compensationModel !== undefined) updatePayload.compensation_model = input.compensationModel;
    if (input.visibility !== undefined) updatePayload.visibility = input.visibility;
    if (input.isDetailsPublic !== undefined) updatePayload.is_details_public = input.isDetailsPublic;
    if (input.status !== undefined) updatePayload.status = input.status;

    if (Object.keys(updatePayload).length > 0) {
      const { error } = await supabase.from("startups").update(updatePayload).eq("id", id);
      if (error) throw mapDatabaseError(error);
    }

    const privatePayload: Record<string, unknown> = {};
    if (input.problemStatement !== undefined) privatePayload.problem_statement = input.problemStatement;
    if (input.proposedSolution !== undefined) privatePayload.proposed_solution = input.proposedSolution;
    if (input.targetAudience !== undefined) privatePayload.target_audience = input.targetAudience;
    if (input.longTermVision !== undefined) privatePayload.long_term_vision = input.longTermVision;
    if (input.applicationRequirements !== undefined) {
      privatePayload.application_requirements = input.applicationRequirements;
    }

    if (Object.keys(privatePayload).length > 0) {
      const { error } = await supabase
        .from("startup_private_details")
        .upsert({ startup_id: id, ...privatePayload }, { onConflict: "startup_id" });
      if (error) throw mapDatabaseError(error);
    }

    const { data: updated } = await supabase.from("startups").select("*").eq("id", id).single();
    return apiOk(updated);
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "startup_delete", 20, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid startup identifier.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("startups")
      .select("owner_id")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Startup not found.");
    if (existing.owner_id !== session.userId) throw new ForbiddenError();

    const { error } = await supabase
      .from("startups")
      .update({ deleted_at: new Date().toISOString(), status: "archived" })
      .eq("id", id);
    if (error) throw mapDatabaseError(error);

    return apiOk({ deleted: true, id });
  } catch (err) {
    return apiError(err);
  }
}

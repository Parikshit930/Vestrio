import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  mapDatabaseError,
} from "@/lib/errors";
import { startupPositionSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "positions_get", 90, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid startup identifier.");

    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new ServiceUnavailableError("Database is not configured yet.");

    const { data, error } = await supabase
      .from("startup_positions")
      .select("*")
      .eq("startup_id", id)
      .order("created_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "positions_create", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid startup identifier.");

    const { supabase, session } = await requireSession();
    const { data: startup } = await supabase
      .from("startups")
      .select("owner_id")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!startup) throw new NotFoundError("Startup not found.");
    if (startup.owner_id !== session.userId) throw new ForbiddenError();

    const raw = await readJsonBody(request, 16 * 1024);
    const input = startupPositionSchema.parse(raw);

    const { data, error } = await supabase
      .from("startup_positions")
      .insert({
        startup_id: id,
        title: input.title,
        description: input.description,
        role_type: input.roleType,
        required_skills: input.requiredSkills,
        experience_level: input.experienceLevel,
        openings_count: input.openingsCount,
        expected_hours_per_week: input.expectedHoursPerWeek ?? null,
        compensation_model: input.compensationModel,
        is_open: input.isOpen,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data, 201);
  } catch (err) {
    return apiError(err);
  }
}

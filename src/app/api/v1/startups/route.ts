import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ServiceUnavailableError, mapDatabaseError } from "@/lib/errors";
import { startupCreateSchema } from "@/lib/validations/schemas";
import { slugify } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "startups_list", 90, 60);
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new ServiceUnavailableError("Database is not configured yet.");

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().slice(0, 100) || "";
    const industry = searchParams.get("industry")?.trim().slice(0, 64) || "";
    const stage = searchParams.get("stage")?.trim().slice(0, 32) || "";
    const workArrangement = searchParams.get("workArrangement")?.trim().slice(0, 24) || "";
    const compensation = searchParams.get("compensation")?.trim().slice(0, 32) || "";
    const skill = searchParams.get("skill")?.trim().slice(0, 64) || "";
    const mine = searchParams.get("mine") === "true";
    const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 12) || 12));
    const offset = (page - 1) * pageSize;

    let query = supabase
      .from("startups")
      .select(
        "id, owner_id, slug, name, logo_url, one_line_idea, industry, product_category, stage, required_skills, expected_hours_per_week, work_arrangement, location_text, timezone, compensation_model, visibility, is_details_public, status, views_count, created_at, updated_at",
        { count: "exact" },
      )
      .is("deleted_at", null);

    if (mine) {
      const { session } = await requireSession();
      query = query.eq("owner_id", session.userId);
    } else {
      query = query.eq("status", "published");
    }

    if (industry) query = query.eq("industry", industry);
    if (stage) query = query.eq("stage", stage);
    if (workArrangement) query = query.eq("work_arrangement", workArrangement);
    if (compensation) query = query.eq("compensation_model", compensation);
    if (skill) query = query.contains("required_skills", [skill]);
    if (q) {
      const safeQ = q.replace(/[%_,()]/g, "");
      query = query.or(`name.ilike.%${safeQ}%,one_line_idea.ilike.%${safeQ}%,industry.ilike.%${safeQ}%`);
    }

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) throw mapDatabaseError(error);

    return apiOk(data ?? [], 200, {
      page,
      pageSize,
      total: count ?? 0,
      hasMore: offset + pageSize < (count ?? 0),
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "startups_create", 15, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 64 * 1024);
    const input = startupCreateSchema.parse(raw);

    const uniqueSuffix = crypto.randomUUID().slice(0, 6);
    const slug = `${slugify(input.name)}-${uniqueSuffix}`;

    const { data: startup, error: startupError } = await supabase
      .from("startups")
      .insert({
        owner_id: session.userId,
        slug,
        name: input.name,
        one_line_idea: input.oneLineIdea,
        industry: input.industry,
        product_category: input.productCategory,
        stage: input.stage,
        required_skills: input.requiredSkills,
        expected_hours_per_week: input.expectedHoursPerWeek ?? null,
        work_arrangement: input.workArrangement,
        location_text: input.locationText ?? null,
        timezone: input.timezone,
        compensation_model: input.compensationModel,
        visibility: input.visibility,
        is_details_public: input.isDetailsPublic,
        status: input.status,
      })
      .select("*")
      .single();

    if (startupError) throw mapDatabaseError(startupError);

    const { error: privateError } = await supabase.from("startup_private_details").insert({
      startup_id: startup.id,
      problem_statement: input.problemStatement,
      proposed_solution: input.proposedSolution,
      target_audience: input.targetAudience,
      long_term_vision: input.longTermVision,
      application_requirements: input.applicationRequirements,
    });

    if (privateError) {
      // Roll back parent row if private details fail to persist
      await supabase.from("startups").delete().eq("id", startup.id);
      throw mapDatabaseError(privateError);
    }

    return apiOk(startup, 201);
  } catch (err) {
    return apiError(err);
  }
}

import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { milestoneCreateSchema } from "@/lib/validations/schemas";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "milestones_create", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid workspace identifier.");

    const { supabase, session } = await requireSession();
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError();

    const raw = (await readJsonBody(request, 8 * 1024)) as Record<string, unknown>;
    const input = milestoneCreateSchema.parse({ ...raw, workspaceId: id });

    const { data, error } = await supabase
      .from("milestones")
      .insert({
        workspace_id: id,
        title: input.title,
        description: input.description,
        due_date: input.dueDate ?? null,
        created_by: session.userId,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    await supabase.from("activity_events").insert({
      workspace_id: id,
      actor_id: session.userId,
      event_type: "milestone_created",
      summary: `${session.profile?.full_name || "Member"} added milestone "${input.title}".`,
    });

    return apiOk(data, 201);
  } catch (err) {
    return apiError(err);
  }
}

const toggleSchema = z.object({
  milestoneId: z.string().uuid(),
  isCompleted: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "milestones_patch", 40, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid workspace identifier.");

    const { supabase, session } = await requireSession();
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError();

    const raw = await readJsonBody(request, 4 * 1024);
    const input = toggleSchema.parse(raw);

    const { data, error } = await supabase
      .from("milestones")
      .update({
        is_completed: input.isCompleted,
        completed_at: input.isCompleted ? new Date().toISOString() : null,
      })
      .eq("id", input.milestoneId)
      .eq("workspace_id", id)
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data);
  } catch (err) {
    return apiError(err);
  }
}

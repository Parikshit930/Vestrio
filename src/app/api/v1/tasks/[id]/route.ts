import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, NotFoundError, mapDatabaseError } from "@/lib/errors";
import { taskUpdateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "tasks_patch", 90, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid task identifier.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("tasks")
      .select("id, workspace_id, title, status")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Task not found.");

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", existing.workspace_id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError();

    const raw = await readJsonBody(request, 16 * 1024);
    const input = taskUpdateSchema.parse(raw);

    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.description !== undefined) payload.description = input.description;
    if (input.status !== undefined) payload.status = input.status;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.assigneeId !== undefined) payload.assignee_id = input.assigneeId;
    if (input.milestoneId !== undefined) payload.milestone_id = input.milestoneId;
    if (input.dueDate !== undefined) payload.due_date = input.dueDate;

    const { data: updated, error } = await supabase
      .from("tasks")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    if (input.status && input.status !== existing.status) {
      await supabase.from("activity_events").insert({
        workspace_id: existing.workspace_id,
        actor_id: session.userId,
        event_type: "task_status_changed",
        summary: `${session.profile?.full_name || "Member"} moved "${existing.title}" to ${input.status.replace(/_/g, " ")}.`,
      });
    }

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
    await enforceRateLimit(request, "tasks_delete", 40, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid task identifier.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("tasks")
      .select("id, workspace_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Task not found.");

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", existing.workspace_id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError();

    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) throw mapDatabaseError(error);

    return apiOk({ deleted: true, id });
  } catch (err) {
    return apiError(err);
  }
}

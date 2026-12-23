import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { taskCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "tasks_create", 60, 60);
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

    const raw = (await readJsonBody(request, 16 * 1024)) as Record<string, unknown>;
    const input = taskCreateSchema.parse({ ...raw, workspaceId: id });

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        workspace_id: id,
        milestone_id: input.milestoneId ?? null,
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        assignee_id: input.assigneeId ?? null,
        created_by: session.userId,
        due_date: input.dueDate ?? null,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    await supabase.from("activity_events").insert({
      workspace_id: id,
      actor_id: session.userId,
      event_type: "task_created",
      summary: `${session.profile?.full_name || "Member"} created task "${input.title}".`,
    });

    if (input.assigneeId && input.assigneeId !== session.userId) {
      const admin = createServiceRoleClient();
      if (admin) {
        await admin.from("notifications").insert({
          user_id: input.assigneeId,
          type: "task_assigned",
          title: "New task assigned to you",
          body: input.title,
          href: `/workspaces/${id}`,
        });
      }
    }

    return apiOk(task, 201);
  } catch (err) {
    return apiError(err);
  }
}

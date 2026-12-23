import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { announcementCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "announcements_create", 20, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid workspace identifier.");

    const { supabase, session } = await requireSession();
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new ForbiddenError("Only workspace admins can post announcements.");
    }

    const raw = (await readJsonBody(request, 8 * 1024)) as Record<string, unknown>;
    const input = announcementCreateSchema.parse({ ...raw, workspaceId: id });

    const { data, error } = await supabase
      .from("workspace_announcements")
      .insert({
        workspace_id: id,
        author_id: session.userId,
        title: input.title,
        body: input.body,
        is_pinned: input.isPinned,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    await supabase.from("activity_events").insert({
      workspace_id: id,
      actor_id: session.userId,
      event_type: "announcement_posted",
      summary: `${session.profile?.full_name || "Admin"} posted announcement "${input.title}".`,
    });

    return apiOk(data, 201);
  } catch (err) {
    return apiError(err);
  }
}

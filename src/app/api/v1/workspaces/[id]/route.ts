import { apiError, apiOk, enforceRateLimit, isValidUuid } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, NotFoundError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "workspace_detail", 90, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid workspace identifier.");

    const { supabase, session } = await requireSession();

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError("You are not a member of this workspace.");

    const [
      { data: workspace, error: wsErr },
      { data: members },
      { data: tasks },
      { data: milestones },
      { data: announcements },
      { data: links },
      { data: activity },
    ] = await Promise.all([
      supabase.from("workspaces").select("*, startups(id, name, slug, stage, industry)").eq("id", id).maybeSingle(),
      supabase.from("workspace_members").select("user_id, role, title, joined_at, profiles(id, full_name, username, avatar_url, headline)").eq("workspace_id", id),
      supabase.from("tasks").select("*").eq("workspace_id", id).order("position", { ascending: true }).order("created_at", { ascending: false }),
      supabase.from("milestones").select("*").eq("workspace_id", id).order("due_date", { ascending: true, nullsFirst: false }),
      supabase.from("workspace_announcements").select("*, profiles:author_id(id, full_name, avatar_url)").eq("workspace_id", id).order("is_pinned", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("workspace_links").select("*").eq("workspace_id", id).order("created_at", { ascending: false }),
      supabase.from("activity_events").select("*").eq("workspace_id", id).order("created_at", { ascending: false }).limit(30),
    ]);

    if (wsErr) throw mapDatabaseError(wsErr);
    if (!workspace) throw new NotFoundError("Workspace not found.");

    // Ensure a linked private team_group conversation exists and includes every workspace member
    let teamConversationId: string | null = null;
    const admin = createServiceRoleClient();
    if (admin) {
      const { data: existingConv } = await admin
        .from("conversations")
        .select("id")
        .eq("workspace_id", id)
        .eq("type", "team_group")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (existingConv) {
        teamConversationId = existingConv.id;
      } else {
        const { data: createdConv } = await admin
          .from("conversations")
          .insert({
            type: "team_group",
            title: `${workspace.name} Team Chat`,
            workspace_id: id,
            created_by: session.userId,
          })
          .select("id")
          .single();
        teamConversationId = createdConv?.id ?? null;
      }

      if (teamConversationId && members && members.length > 0) {
        await admin.from("conversation_members").upsert(
          members.map((m) => ({
            conversation_id: teamConversationId,
            user_id: m.user_id,
          })),
          { onConflict: "conversation_id,user_id", ignoreDuplicates: true },
        );
      }
    }

    return apiOk({
      workspace,
      myRole: membership.role,
      currentUserId: session.userId,
      teamConversationId,
      members: members ?? [],
      tasks: tasks ?? [],
      milestones: milestones ?? [],
      announcements: announcements ?? [],
      links: links ?? [],
      activity: activity ?? [],
    });
  } catch (err) {
    return apiError(err);
  }
}

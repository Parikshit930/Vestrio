import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/errors";
import { workspaceCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "workspaces_get", 60, 60);
    const { supabase, session } = await requireSession();

    const { data: memberships, error: mErr } = await supabase
      .from("workspace_members")
      .select("workspace_id, role, title, joined_at, workspaces(id, name, description, startup_id, meeting_url, owner_id, created_at, updated_at, startups(id, name, slug, stage))")
      .eq("user_id", session.userId)
      .order("joined_at", { ascending: false });

    if (mErr) throw mapDatabaseError(mErr);
    return apiOk(memberships ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "workspaces_create", 15, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = workspaceCreateSchema.parse(raw);

    const { data: ws, error: wsErr } = await supabase
      .from("workspaces")
      .insert({
        name: input.name,
        description: input.description,
        startup_id: input.startupId ?? null,
        meeting_url: input.meetingUrl ?? null,
        owner_id: session.userId,
      })
      .select("*")
      .single();

    if (wsErr) throw mapDatabaseError(wsErr);

    const { error: memErr } = await supabase.from("workspace_members").insert({
      workspace_id: ws.id,
      user_id: session.userId,
      role: "owner",
      title: "Workspace Owner",
    });

    if (memErr) throw mapDatabaseError(memErr);

    // Optionally create a linked team group conversation
    const admin = createServiceRoleClient();
    if (admin) {
      const { data: conv } = await admin
        .from("conversations")
        .insert({
          type: "team_group",
          title: `${ws.name} Team Chat`,
          workspace_id: ws.id,
          created_by: session.userId,
        })
        .select("id")
        .single();

      if (conv) {
        await admin.from("conversation_members").insert({
          conversation_id: conv.id,
          user_id: session.userId,
          last_read_at: new Date().toISOString(),
        });
      }
    }

    await supabase.from("activity_events").insert({
      workspace_id: ws.id,
      actor_id: session.userId,
      event_type: "workspace_created",
      summary: `${session.profile?.full_name || "Founder"} created this workspace.`,
    });

    return apiOk(ws, 201);
  } catch (err) {
    return apiError(err);
  }
}

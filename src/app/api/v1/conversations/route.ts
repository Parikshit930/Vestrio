import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { conversationCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "conversations_get", 60, 60);
    const { supabase, session } = await requireSession();

    const { data: memberships, error: mErr } = await supabase
      .from("conversation_members")
      .select("conversation_id, last_read_at, is_muted")
      .eq("user_id", session.userId);

    if (mErr) throw mapDatabaseError(mErr);
    if (!memberships || memberships.length === 0) return apiOk([]);

    const convIds = memberships.map((m) => m.conversation_id);
    const { data: conversations, error: cErr } = await supabase
      .from("conversations")
      .select("id, type, title, workspace_id, last_message_at, created_at, conversation_members(user_id, profiles(id, full_name, username, avatar_url, headline))")
      .in("id", convIds)
      .order("last_message_at", { ascending: false, nullsFirst: false });

    if (cErr) throw mapDatabaseError(cErr);

    const readMap = new Map(memberships.map((m) => [m.conversation_id, m.last_read_at]));
    return apiOk(
      (conversations ?? []).map((conv) => ({
        ...conv,
        myLastReadAt: readMap.get(conv.id) ?? null,
      })),
    );
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "conversations_create", 25, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 4 * 1024);
    const input = conversationCreateSchema.parse(raw);

    if (input.recipientId === session.userId) {
      throw new BadRequestError("Cannot start a conversation with yourself.");
    }

    const { data: blocked } = await supabase.rpc("is_blocked_pair", {
      user_a: session.userId,
      user_b: input.recipientId,
    });
    if (blocked) throw new ForbiddenError("Messaging is blocked between these accounts.");

    const admin = createServiceRoleClient();
    if (!admin) {
      throw new ForbiddenError("Messaging service configuration is incomplete. Please contact support.");
    }

    // Reuse existing 1:1 conversation if one exists
    const { data: myConvs } = await admin
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", session.userId);

    const myConvIds = (myConvs ?? []).map((c) => c.conversation_id);
    if (myConvIds.length > 0) {
      const { data: shared } = await admin
        .from("conversation_members")
        .select("conversation_id, conversations!inner(id, type)")
        .eq("user_id", input.recipientId)
        .in("conversation_id", myConvIds);

      const existingDirect = (shared ?? []).find((row) => {
        const c = Array.isArray(row.conversations) ? row.conversations[0] : row.conversations;
        return c?.type === "direct";
      });
      if (existingDirect) {
        return apiOk({ id: existingDirect.conversation_id, reused: true });
      }
    }

    const { data: created, error: convErr } = await admin
      .from("conversations")
      .insert({
        type: "direct",
        created_by: session.userId,
      })
      .select("*")
      .single();

    if (convErr) throw mapDatabaseError(convErr);

    const { error: membersErr } = await admin.from("conversation_members").insert([
      { conversation_id: created.id, user_id: session.userId, last_read_at: new Date().toISOString() },
      { conversation_id: created.id, user_id: input.recipientId },
    ]);
    if (membersErr) throw mapDatabaseError(membersErr);

    return apiOk(created, 201);
  } catch (err) {
    return apiError(err);
  }
}

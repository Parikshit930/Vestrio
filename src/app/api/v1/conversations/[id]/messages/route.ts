import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const sendSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(4000),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "messages_get", 120, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid conversation identifier.");

    const { supabase, session } = await requireSession();

    // Verify membership server-side in addition to RLS
    const { data: membership } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("conversation_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError("You are not a member of this conversation.");

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().slice(0, 80) || "";

    let query = supabase
      .from("messages")
      .select("id, conversation_id, sender_id, body, is_edited, created_at, updated_at, profiles:sender_id(id, full_name, avatar_url, username)")
      .eq("conversation_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(150);

    if (q) {
      query = query.ilike("body", `%${q.replace(/[%_,()]/g, "")}%`);
    }

    const { data, error } = await query;
    if (error) throw mapDatabaseError(error);

    // Update read timestamp
    await supabase
      .from("conversation_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", id)
      .eq("user_id", session.userId);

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
    await enforceRateLimit(request, "messages_post", 60, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid conversation identifier.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = sendSchema.parse(raw);

    const { data: members } = await supabase
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", id);

    if (!members || !members.some((m) => m.user_id === session.userId)) {
      throw new ForbiddenError("You are not a member of this conversation.");
    }

    // Check blocks against other members in 1:1 conversations
    if (members.length === 2) {
      const other = members.find((m) => m.user_id !== session.userId);
      if (other) {
        const { data: blocked } = await supabase.rpc("is_blocked_pair", {
          user_a: session.userId,
          user_b: other.user_id,
        });
        if (blocked) throw new ForbiddenError("Cannot send messages to a blocked account.");
      }
    }

    const { data: msg, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: id,
        sender_id: session.userId,
        body: input.body,
      })
      .select("id, conversation_id, sender_id, body, is_edited, created_at, updated_at")
      .single();

    if (error) throw mapDatabaseError(error);

    const admin = createServiceRoleClient();
    if (admin) {
      const nowIso = new Date().toISOString();
      await admin.from("conversations").update({ last_message_at: nowIso }).eq("id", id);

      const recipients = members.filter((m) => m.user_id !== session.userId);
      if (recipients.length > 0) {
        await admin.from("notifications").insert(
          recipients.map((r) => ({
            user_id: r.user_id,
            type: "new_message",
            title: `New message from ${session.profile?.full_name || "a team member"}`,
            body: "Open your inbox to read this private message.",
            href: `/messages?c=${id}`,
          })),
        );
      }
    }

    return apiOk(msg, 201);
  } catch (err) {
    return apiError(err);
  }
}

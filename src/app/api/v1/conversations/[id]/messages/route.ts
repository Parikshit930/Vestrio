import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  decryptMessageBody,
  encryptMessageBody,
  isChatEncryptionEnabled,
} from "@/lib/security/chat-crypto";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const sendSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(4000),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "messages_get", 180, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid conversation identifier.");

    const { supabase, session } = await requireSession();

    // Verify membership server-side in addition to PostgreSQL RLS
    const { data: membership } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("conversation_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!membership) throw new ForbiddenError("You are not a member of this conversation.");

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase().slice(0, 80) || "";

    const { data, error } = await supabase
      .from("messages")
      .select(
        "id, conversation_id, sender_id, body, is_edited, created_at, updated_at, profiles:sender_id(id, full_name, avatar_url, username)",
      )
      .eq("conversation_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(200);

    if (error) throw mapDatabaseError(error);

    // Decrypt messages server-side using room-scoped HKDF + AES-256-GCM key
    const decrypted = await Promise.all(
      (data ?? []).map(async (row) => ({
        ...row,
        body: await decryptMessageBody(row.body, id),
      })),
    );

    const filtered = q
      ? decrypted.filter((row) => row.body.toLowerCase().includes(q))
      : decrypted;

    // Update read timestamp
    await supabase
      .from("conversation_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", id)
      .eq("user_id", session.userId);

    return apiOk(filtered, 200, {
      encryption: isChatEncryptionEnabled() ? "aes-256-gcm" : "tls-only",
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "messages_post", 90, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid conversation identifier.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = sendSchema.parse(raw);

    const [{ data: conv }, { data: members }] = await Promise.all([
      supabase.from("conversations").select("id, type, title").eq("id", id).maybeSingle(),
      supabase.from("conversation_members").select("user_id").eq("conversation_id", id),
    ]);

    if (!conv || !members || !members.some((m) => m.user_id === session.userId)) {
      throw new ForbiddenError("You are not a member of this conversation.");
    }

    // Check blocks in 1:1 direct conversations
    if (conv.type === "direct" && members.length === 2) {
      const other = members.find((m) => m.user_id !== session.userId);
      if (other) {
        const { data: blocked } = await supabase.rpc("is_blocked_pair", {
          user_a: session.userId,
          user_b: other.user_id,
        });
        if (blocked) throw new ForbiddenError("Cannot send messages to a blocked account.");
      }
    }

    // Encrypt message body before storing in PostgreSQL (random 96-bit IV + AAD bound to room ID)
    const encryptedBody = await encryptMessageBody(input.body, id);

    const { data: msg, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: id,
        sender_id: session.userId,
        body: encryptedBody,
      })
      .select("id, conversation_id, sender_id, is_edited, created_at, updated_at")
      .single();

    if (error) throw mapDatabaseError(error);

    const admin = createServiceRoleClient();
    if (admin) {
      const nowIso = new Date().toISOString();
      await admin.from("conversations").update({ last_message_at: nowIso }).eq("id", id);

      // Avoid spamming notifications for the open global community room
      if (conv.type !== "community") {
        const recipients = members.filter((m) => m.user_id !== session.userId);
        if (recipients.length > 0) {
          await admin.from("notifications").insert(
            recipients.map((r) => ({
              user_id: r.user_id,
              type: "new_message",
              title: conv.title
                ? `New message in ${conv.title}`
                : `New message from ${session.profile?.full_name || "a member"}`,
              body: "Open your encrypted chat to read this message.",
              href: `/messages?c=${id}`,
            })),
          );
        }
      }
    }

    return apiOk(
      {
        ...msg,
        body: input.body,
        profiles: {
          id: session.userId,
          full_name: session.profile?.full_name ?? "You",
          avatar_url: session.profile?.avatar_url ?? null,
          username: session.profile?.username ?? null,
        },
      },
      201,
    );
  } catch (err) {
    return apiError(err);
  }
}

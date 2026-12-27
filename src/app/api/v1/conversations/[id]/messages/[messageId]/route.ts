import { apiError, apiOk, enforceRateLimit, isValidUuid } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, mapDatabaseError, NotFoundError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; messageId: string }> },
) {
  try {
    await enforceRateLimit(request, "messages_delete", 40, 60);
    const { id, messageId } = await context.params;
    if (!isValidUuid(id) || !isValidUuid(messageId)) {
      throw new BadRequestError("Invalid identifier.");
    }

    const { supabase, session } = await requireSession();
    const { data: msg } = await supabase
      .from("messages")
      .select("id, sender_id, conversation_id")
      .eq("id", messageId)
      .eq("conversation_id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!msg) throw new NotFoundError("Message not found.");
    if (msg.sender_id !== session.userId) {
      throw new ForbiddenError("You can only delete your own messages.");
    }

    const { error } = await supabase
      .from("messages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", messageId);

    if (error) throw mapDatabaseError(error);
    return apiOk({ deleted: true, id: messageId });
  } catch (err) {
    return apiError(err);
  }
}

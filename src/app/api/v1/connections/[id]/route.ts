import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, NotFoundError, mapDatabaseError } from "@/lib/errors";
import { connectionRespondSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "connections_patch", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid connection identifier.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 4 * 1024);
    const input = connectionRespondSchema.parse(raw);

    const { data: existing, error: fetchErr } = await supabase
      .from("connection_requests")
      .select("id, requester_id, recipient_id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) throw mapDatabaseError(fetchErr);
    if (!existing) throw new NotFoundError("Connection request not found.");

    const isRequester = existing.requester_id === session.userId;
    const isRecipient = existing.recipient_id === session.userId;

    if (input.status === "withdrawn" && !isRequester) throw new ForbiddenError();
    if (["accepted", "rejected", "blocked"].includes(input.status) && !isRecipient) {
      throw new ForbiddenError();
    }

    const { data: updated, error: updErr } = await supabase
      .from("connection_requests")
      .update({
        status: input.status,
        responded_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) throw mapDatabaseError(updErr);

    const admin = createServiceRoleClient();
    if (input.status === "blocked" && isRecipient) {
      await supabase.from("user_blocks").upsert(
        { blocker_id: session.userId, blocked_id: existing.requester_id, reason: "Blocked from connection request" },
        { onConflict: "blocker_id,blocked_id" },
      );
    }

    if (input.status === "accepted" && admin) {
      await admin.from("notifications").insert({
        user_id: existing.requester_id,
        type: "connection_accepted",
        title: "Connection accepted",
        body: `${session.profile?.full_name || "A member"} accepted your connection request.`,
        href: "/connections",
      });
    }

    return apiOk(updated);
  } catch (err) {
    return apiError(err);
  }
}

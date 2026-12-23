import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";
import { connectionRequestSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "connections_get", 60, 60);
    const { supabase, session } = await requireSession();

    const { data, error } = await supabase
      .from("connection_requests")
      .select(
        "id, requester_id, recipient_id, startup_id, request_type, message, status, created_at, updated_at, requester:requester_id(id, full_name, username, avatar_url, headline, intent), recipient:recipient_id(id, full_name, username, avatar_url, headline, intent), startups(id, name, slug)",
      )
      .or(`requester_id.eq.${session.userId},recipient_id.eq.${session.userId}`)
      .order("updated_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "connections_create", 25, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 8 * 1024);
    const input = connectionRequestSchema.parse(raw);

    if (input.recipientId === session.userId) {
      throw new BadRequestError("You cannot send a connection request to yourself.");
    }

    const { data: blocked } = await supabase.rpc("is_blocked_pair", {
      user_a: session.userId,
      user_b: input.recipientId,
    });
    if (blocked) {
      throw new ForbiddenError("You cannot connect with this user.");
    }

    const { data: created, error } = await supabase
      .from("connection_requests")
      .insert({
        requester_id: session.userId,
        recipient_id: input.recipientId,
        startup_id: input.startupId ?? null,
        request_type: input.requestType,
        message: input.message,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    const admin = createServiceRoleClient();
    if (admin) {
      await admin.from("notifications").insert({
        user_id: input.recipientId,
        type: input.requestType === "startup_invite" ? "team_invitation" : "connection_request",
        title: input.requestType === "startup_invite" ? "New startup team invitation" : "New connection request",
        body: `${session.profile?.full_name || "A member"} sent you a ${input.requestType === "startup_invite" ? "team invitation" : "connection request"}.`,
        href: "/connections",
      });
    }

    return apiOk(created, 201);
  } catch (err) {
    return apiError(err);
  }
}

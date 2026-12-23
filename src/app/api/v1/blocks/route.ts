import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, mapDatabaseError } from "@/lib/errors";
import { blockUserSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "blocks_get", 40, 60);
    const { supabase, session } = await requireSession();
    const { data, error } = await supabase
      .from("user_blocks")
      .select("blocked_id, reason, created_at, profiles:blocked_id(id, full_name, username)")
      .eq("blocker_id", session.userId)
      .order("created_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "blocks_create", 25, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 4 * 1024);
    const input = blockUserSchema.parse(raw);

    if (input.blockedId === session.userId) {
      throw new BadRequestError("You cannot block yourself.");
    }

    const { error } = await supabase
      .from("user_blocks")
      .upsert(
        {
          blocker_id: session.userId,
          blocked_id: input.blockedId,
          reason: input.reason,
        },
        { onConflict: "blocker_id,blocked_id" },
      );

    if (error) throw mapDatabaseError(error);
    return apiOk({ blocked: true, blockedId: input.blockedId }, 201);
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await enforceRateLimit(request, "blocks_delete", 25, 60);
    const { supabase, session } = await requireSession();
    const { searchParams } = new URL(request.url);
    const blockedId = searchParams.get("blockedId") || "";
    if (!isValidUuid(blockedId)) throw new BadRequestError("Valid blockedId required.");

    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", session.userId)
      .eq("blocked_id", blockedId);

    if (error) throw mapDatabaseError(error);
    return apiOk({ unblocked: true, blockedId });
  } catch (err) {
    return apiError(err);
  }
}

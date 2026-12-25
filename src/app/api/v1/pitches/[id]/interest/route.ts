import { apiError, apiOk, enforceRateLimit, isValidUuid } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "pitch_interest_toggle", 40, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid pitch id.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("pitch_interests")
      .select("pitch_id")
      .eq("pitch_id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("pitch_interests")
        .delete()
        .eq("pitch_id", id)
        .eq("user_id", session.userId);
      if (error) throw mapDatabaseError(error);
      return apiOk({ saved: false, pitchId: id });
    }

    const { error } = await supabase.from("pitch_interests").insert({
      pitch_id: id,
      user_id: session.userId,
    });
    if (error) throw mapDatabaseError(error);
    return apiOk({ saved: true, pitchId: id }, 201);
  } catch (err) {
    return apiError(err);
  }
}

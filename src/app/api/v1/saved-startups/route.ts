import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, mapDatabaseError } from "@/lib/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const toggleSchema = z.object({
  startupId: z.string().uuid(),
});

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "saved_get", 60, 60);
    const { supabase, session } = await requireSession();
    const { data, error } = await supabase
      .from("saved_startups")
      .select("startup_id, created_at, startups(id, name, slug, one_line_idea, industry, stage, work_arrangement, compensation_model)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "saved_toggle", 40, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 2 * 1024);
    const { startupId } = toggleSchema.parse(raw);
    if (!isValidUuid(startupId)) throw new BadRequestError("Invalid startupId.");

    const { data: existing } = await supabase
      .from("saved_startups")
      .select("startup_id")
      .eq("user_id", session.userId)
      .eq("startup_id", startupId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("saved_startups")
        .delete()
        .eq("user_id", session.userId)
        .eq("startup_id", startupId);
      return apiOk({ saved: false, startupId });
    }

    const { error } = await supabase.from("saved_startups").insert({
      user_id: session.userId,
      startup_id: startupId,
    });
    if (error) throw mapDatabaseError(error);
    return apiOk({ saved: true, startupId }, 201);
  } catch (err) {
    return apiError(err);
  }
}

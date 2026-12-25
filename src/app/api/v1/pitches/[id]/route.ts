import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, mapDatabaseError, NotFoundError } from "@/lib/errors";
import { optionalHttpsUrl } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

const pitchPatchSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  oneLiner: z.string().trim().min(8).max(240).optional(),
  problem: z.string().trim().max(3000).optional(),
  solution: z.string().trim().max(3000).optional(),
  marketOpportunity: z.string().trim().max(2000).optional(),
  businessModel: z.string().trim().max(2000).optional(),
  traction: z.string().trim().max(1500).optional(),
  helpNeeded: z.string().trim().max(1500).optional(),
  deckUrl: optionalHttpsUrl,
  videoUrl: optionalHttpsUrl,
  scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  visibility: z.enum(["public", "members_only", "private"]).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "pitches_patch", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid pitch id.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("pitches")
      .select("id, owner_id")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Pitch not found.");
    if (existing.owner_id !== session.userId) throw new ForbiddenError("Only the owner can edit this pitch.");

    const raw = await readJsonBody(request, 32 * 1024);
    const input = pitchPatchSchema.parse(raw);

    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.oneLiner !== undefined) payload.one_liner = input.oneLiner;
    if (input.problem !== undefined) payload.problem = input.problem;
    if (input.solution !== undefined) payload.solution = input.solution;
    if (input.marketOpportunity !== undefined) payload.market_opportunity = input.marketOpportunity;
    if (input.businessModel !== undefined) payload.business_model = input.businessModel;
    if (input.traction !== undefined) payload.traction = input.traction;
    if (input.helpNeeded !== undefined) payload.help_needed = input.helpNeeded;
    if (input.deckUrl !== undefined) payload.deck_url = input.deckUrl;
    if (input.videoUrl !== undefined) payload.video_url = input.videoUrl;
    if (input.scheduledAt !== undefined) payload.scheduled_at = input.scheduledAt;
    if (input.visibility !== undefined) payload.visibility = input.visibility;
    if (input.status !== undefined) payload.status = input.status;

    const { data, error } = await supabase
      .from("pitches")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data);
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "pitches_delete", 20, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid pitch id.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("pitches")
      .select("id, owner_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Pitch not found.");
    if (existing.owner_id !== session.userId) throw new ForbiddenError("Only the owner can delete this pitch.");

    const { error } = await supabase
      .from("pitches")
      .update({ deleted_at: new Date().toISOString(), status: "archived" })
      .eq("id", id);

    if (error) throw mapDatabaseError(error);
    return apiOk({ deleted: true, id });
  } catch (err) {
    return apiError(err);
  }
}

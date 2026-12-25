import { apiError, apiOk, enforceRateLimit, isValidUuid } from "@/lib/api/response";
import { getOptionalSession } from "@/lib/auth/session";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, ForbiddenError, NotFoundError, ServiceUnavailableError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/**
 * Generates a short-lived signed URL (5 minutes) for an authorized pitch deck.
 * - Verifies visibility on `public.pitches` via the caller's RLS-scoped client first.
 * - Only owners can sign directly under the `portfolios` own-folder RLS policy;
 *   other authorized viewers use the server-only admin client once configured.
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "pitch_deck_sign", 40, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid pitch id.");

    const session = await getOptionalSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) throw new ServiceUnavailableError("Storage service is not configured.");

    const { data: pitch } = await supabase
      .from("pitches")
      .select("id, owner_id, visibility, status, deck_storage_path")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!pitch || !pitch.deck_storage_path) {
      throw new NotFoundError("Pitch deck not found.");
    }

    const isOwner = Boolean(session && pitch.owner_id === session.userId);
    if (!isOwner && (pitch.status !== "published" || pitch.visibility === "private")) {
      throw new ForbiddenError("Not authorized to access this pitch deck.");
    }
    if (!isOwner && pitch.visibility === "members_only" && !session) {
      throw new ForbiddenError("Sign in to view this members-only pitch deck.");
    }

    const signerClient = isOwner ? supabase : createServiceRoleClient();
    if (!signerClient) {
      throw new ServiceUnavailableError(
        "Shared private deck access requires server storage credentials to be configured by the administrator.",
      );
    }

    const { data: signed, error } = await signerClient.storage
      .from("portfolios")
      .createSignedUrl(pitch.deck_storage_path, 300);

    if (error || !signed?.signedUrl) {
      throw new NotFoundError("Unable to generate a temporary link for this deck.");
    }

    return apiOk({ url: signed.signedUrl, expiresInSeconds: 300 });
  } catch (err) {
    return apiError(err);
  }
}

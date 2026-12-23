import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import {
  accountDeletionRequestSchema,
  privacyRequestCreateSchema,
} from "@/lib/validations/schemas";
import { z } from "zod";

export const dynamic = "force-dynamic";

const postSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("privacy_request"), payload: privacyRequestCreateSchema }),
  z.object({ action: z.literal("delete_account"), payload: accountDeletionRequestSchema }),
  z.object({ action: z.literal("cancel_deletion") }),
]);

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "privacy_get", 40, 60);
    const { supabase, session } = await requireSession();

    const [{ data: requests }, { data: deletion }, { data: consents }] = await Promise.all([
      supabase
        .from("privacy_requests")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("account_deletion_requests")
        .select("*")
        .eq("user_id", session.userId)
        .maybeSingle(),
      supabase
        .from("consent_records")
        .select("id, purpose, granted, source, created_at, policy_versions(version, title)")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    return apiOk({
      requests: requests ?? [],
      deletionRequest: deletion ?? null,
      consents: consents ?? [],
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "privacy_post", 10, 300);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const parsed = postSchema.parse(raw);

    if (parsed.action === "privacy_request") {
      const ackDueAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const resolutionDueAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();

      const { data, error } = await supabase
        .from("privacy_requests")
        .insert({
          user_id: session.userId,
          request_type: parsed.payload.requestType,
          description: parsed.payload.description,
          status: "submitted",
          ack_due_at: ackDueAt,
          resolution_due_at: resolutionDueAt,
        })
        .select("*")
        .single();

      if (error) throw mapDatabaseError(error);
      return apiOk(data, 201);
    }

    if (parsed.action === "delete_account") {
      const scheduledPurgeAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("account_deletion_requests")
        .upsert(
          {
            user_id: session.userId,
            reason: parsed.payload.reason,
            status: "pending",
            scheduled_purge_at: scheduledPurgeAt,
            requested_at: new Date().toISOString(),
            cancelled_at: null,
          },
          { onConflict: "user_id" },
        )
        .select("*")
        .single();

      if (error) throw mapDatabaseError(error);
      return apiOk(data, 201);
    }

    // Cancel pending account deletion
    const { data, error } = await supabase
      .from("account_deletion_requests")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("user_id", session.userId)
      .eq("status", "pending")
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data);
  } catch (err) {
    return apiError(err);
  }
}

import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireRoles } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getClientIp, hashIdentifier } from "@/lib/security/audit";
import { ServiceUnavailableError, mapDatabaseError } from "@/lib/errors";
import { adminModerationActionSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "admin_moderation", 30, 60);
    const { session } = await requireRoles(["moderator", "admin", "super_admin"], {
      requireMfa: process.env.REQUIRE_ADMIN_MFA !== "false",
    });

    const admin = createServiceRoleClient();
    if (!admin) {
      throw new ServiceUnavailableError("Service-role key is not configured for admin actions.");
    }

    const raw = await readJsonBody(request, 16 * 1024);
    const input = adminModerationActionSchema.parse(raw);

    const { data: action, error } = await admin
      .from("moderation_actions")
      .insert({
        report_id: input.reportId ?? null,
        actor_id: session.userId,
        target_user_id: input.targetUserId ?? null,
        target_startup_id: input.targetStartupId ?? null,
        action_type: input.actionType,
        reason: input.reason,
        evidence_preserved: input.evidencePreserved,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    // Apply targeted state change safely
    if (input.targetUserId) {
      if (input.actionType === "suspend_user") {
        await admin.from("profiles").update({ account_status: "suspended" }).eq("id", input.targetUserId);
      } else if (input.actionType === "ban_user") {
        await admin.from("profiles").update({ account_status: "banned" }).eq("id", input.targetUserId);
      } else if (input.actionType === "restore_user") {
        await admin.from("profiles").update({ account_status: "active" }).eq("id", input.targetUserId);
      }
    }

    if (input.targetStartupId) {
      if (input.actionType === "remove_startup") {
        await admin.from("startups").update({ status: "removed" }).eq("id", input.targetStartupId);
      } else if (input.actionType === "restore_startup") {
        await admin.from("startups").update({ status: "published" }).eq("id", input.targetStartupId);
      }
    }

    if (input.reportId) {
      const nextStatus =
        input.actionType === "dismiss_report"
          ? "dismissed"
          : input.actionType === "escalate"
            ? "escalated"
            : "action_taken";
      await admin
        .from("reports")
        .update({
          status: nextStatus,
          resolution_note: input.reason,
          resolved_at: nextStatus === "escalated" ? null : new Date().toISOString(),
        })
        .eq("id", input.reportId);
    }

    // Append-only audit log
    const ipHash = await hashIdentifier(getClientIp(request.headers));
    await admin.from("admin_audit_logs").insert({
      actor_id: session.userId,
      actor_role: session.roles[0] || "moderator",
      action: `moderation:${input.actionType}`,
      resource_type: input.targetStartupId ? "startup" : input.targetUserId ? "profile" : "report",
      resource_id: input.targetStartupId ?? input.targetUserId ?? input.reportId ?? null,
      reason: input.reason,
      ip_hash: ipHash,
    });

    return apiOk(action, 201);
  } catch (err) {
    return apiError(err);
  }
}

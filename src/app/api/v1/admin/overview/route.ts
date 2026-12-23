import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { requireRoles } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "admin_overview", 40, 60);
    // Strict RBAC + AAL2 MFA enforcement
    await requireRoles(["moderator", "support", "admin", "super_admin"], {
      requireMfa: process.env.REQUIRE_ADMIN_MFA !== "false",
    });

    const admin = createServiceRoleClient();
    if (!admin) {
      return apiOk({
        configured: false,
        stats: {
          totalAccounts: 0,
          founders: 0,
          builders: 0,
          publishedStartups: 0,
          activeWorkspaces: 0,
          openReports: 0,
          pendingPrivacyRequests: 0,
        },
        recentReports: [],
        auditLogs: [],
        featureFlags: [],
      });
    }

    const [
      { count: totalAccounts },
      { count: founders },
      { count: builders },
      { count: publishedStartups },
      { count: activeWorkspaces },
      { count: openReports },
      { count: pendingPrivacyRequests },
      { data: recentReports, error: rErr },
      { data: auditLogs },
      { data: featureFlags },
    ] = await Promise.all([
      admin.from("profiles").select("*", { count: "exact", head: true }).is("deleted_at", null),
      admin.from("profiles").select("*", { count: "exact", head: true }).in("intent", ["founder", "both"]).is("deleted_at", null),
      admin.from("profiles").select("*", { count: "exact", head: true }).in("intent", ["builder", "both"]).is("deleted_at", null),
      admin.from("startups").select("*", { count: "exact", head: true }).eq("status", "published").is("deleted_at", null),
      admin.from("workspaces").select("*", { count: "exact", head: true }).is("archived_at", null),
      admin.from("reports").select("*", { count: "exact", head: true }).in("status", ["open", "under_review", "escalated"]),
      admin.from("privacy_requests").select("*", { count: "exact", head: true }).in("status", ["submitted", "verifying", "in_progress"]),
      admin.from("reports").select("id, target_type, target_id, category, description, status, response_due_at, created_at").order("created_at", { ascending: false }).limit(25),
      admin.from("admin_audit_logs").select("id, actor_id, actor_role, action, resource_type, resource_id, reason, created_at").order("created_at", { ascending: false }).limit(40),
      admin.from("feature_flags").select("*").order("key", { ascending: true }),
    ]);

    if (rErr) throw mapDatabaseError(rErr);

    return apiOk({
      configured: true,
      stats: {
        totalAccounts: totalAccounts ?? 0,
        founders: founders ?? 0,
        builders: builders ?? 0,
        publishedStartups: publishedStartups ?? 0,
        activeWorkspaces: activeWorkspaces ?? 0,
        openReports: openReports ?? 0,
        pendingPrivacyRequests: pendingPrivacyRequests ?? 0,
      },
      recentReports: recentReports ?? [],
      auditLogs: auditLogs ?? [],
      featureFlags: featureFlags ?? [],
    });
  } catch (err) {
    return apiError(err);
  }
}

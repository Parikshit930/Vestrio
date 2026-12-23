import { NextResponse } from "next/server";
import { apiError, enforceRateLimit } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Self-service DPDP data export endpoint.
 * Exports ONLY the authenticated user's own records.
 */
export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "privacy_export", 5, 3600);
    const { supabase, session } = await requireSession();

    const [
      { data: profile },
      { data: privateProfile },
      { data: startups },
      { data: applications },
      { data: connections },
      { data: notifications },
      { data: consents },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", session.userId).maybeSingle(),
      supabase.from("profile_private").select("*").eq("user_id", session.userId).maybeSingle(),
      supabase.from("startups").select("*").eq("owner_id", session.userId),
      supabase.from("applications").select("*").eq("applicant_id", session.userId),
      supabase
        .from("connection_requests")
        .select("*")
        .or(`requester_id.eq.${session.userId},recipient_id.eq.${session.userId}`),
      supabase.from("notifications").select("*").eq("user_id", session.userId).limit(500),
      supabase.from("consent_records").select("*").eq("user_id", session.userId),
    ]);

    const exportBundle = {
      exportedAt: new Date().toISOString(),
      accountId: session.userId,
      email: session.email,
      profile,
      privateSettings: privateProfile,
      startups: startups ?? [],
      applications: applications ?? [],
      connectionRequests: connections ?? [],
      notifications: notifications ?? [],
      consentRecords: consents ?? [],
    };

    return new NextResponse(JSON.stringify(exportBundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="vestrio-data-export-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store, private",
      },
    });
  } catch (err) {
    return apiError(err);
  }
}

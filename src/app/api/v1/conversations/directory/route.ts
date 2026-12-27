import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

/**
 * Returns discoverable Vestrio members for starting a Direct Message or Group Chat.
 * Automatically honors PostgreSQL RLS visibility & blocking policies.
 */
export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "chat_directory", 60, 60);
    const { supabase, session } = await requireSession();
    const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 60) || "";

    let query = supabase
      .from("profiles")
      .select("id, full_name, username, headline, avatar_url")
      .neq("id", session.userId)
      .eq("account_status", "active")
      .is("deleted_at", null)
      .order("full_name", { ascending: true })
      .limit(30);

    if (q) {
      const safeQ = q.replace(/[%_,()]/g, "");
      if (safeQ) {
        query = query.or(`full_name.ilike.%${safeQ}%,username.ilike.%${safeQ}%,headline.ilike.%${safeQ}%`);
      }
    }

    const { data, error } = await query;
    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

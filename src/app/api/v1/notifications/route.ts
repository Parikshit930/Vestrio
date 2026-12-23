import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const markSchema = z.object({
  markAllRead: z.boolean().optional(),
  notificationId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "notifications_get", 90, 60);
    const { supabase, session } = await requireSession();

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(60);

    if (error) throw mapDatabaseError(error);
    const unreadCount = (data ?? []).filter((n) => !n.is_read).length;

    return apiOk(data ?? [], 200, { unreadCount });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await enforceRateLimit(request, "notifications_patch", 60, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 4 * 1024);
    const input = markSchema.parse(raw);

    const nowIso = new Date().toISOString();
    if (input.markAllRead) {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: nowIso })
        .eq("user_id", session.userId)
        .eq("is_read", false);
      if (error) throw mapDatabaseError(error);
      return apiOk({ updated: "all" });
    }

    if (input.notificationId) {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: nowIso })
        .eq("id", input.notificationId)
        .eq("user_id", session.userId);
      if (error) throw mapDatabaseError(error);
      return apiOk({ updated: input.notificationId });
    }

    return apiOk({ updated: "none" });
  } catch (err) {
    return apiError(err);
  }
}

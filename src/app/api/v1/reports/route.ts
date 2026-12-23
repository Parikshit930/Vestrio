import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { reportCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "reports_get", 40, 60);
    const { supabase, session } = await requireSession();
    const { data, error } = await supabase
      .from("reports")
      .select("id, target_type, target_id, category, status, response_due_at, created_at, updated_at")
      .eq("reporter_id", session.userId)
      .order("created_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "reports_create", 10, 300);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = reportCreateSchema.parse(raw);

    // Configurable SLA deadline (default 15 days; shorter 24h for unlawful content review queue)
    const hours = input.category === "unlawful_content" || input.category === "safety_concern" ? 24 : 360;
    const dueAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: session.userId,
        target_type: input.targetType,
        target_id: input.targetId ?? null,
        category: input.category,
        description: input.description,
        evidence_note: input.evidenceNote,
        status: "open",
        response_due_at: dueAt,
      })
      .select("id, status, category, response_due_at, created_at")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data, 201);
  } catch (err) {
    return apiError(err);
  }
}

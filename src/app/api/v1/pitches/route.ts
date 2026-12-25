import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { getOptionalSession, requireSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/errors";
import { optionalHttpsUrl } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

const pitchCreateSchema = z.object({
  startupId: z.string().uuid().nullable().optional(),
  startupName: z.string().trim().min(2).max(120),
  title: z.string().trim().min(3).max(160),
  oneLiner: z.string().trim().min(8).max(240),
  problem: z.string().trim().max(3000).optional().default(""),
  solution: z.string().trim().max(3000).optional().default(""),
  marketOpportunity: z.string().trim().max(2000).optional().default(""),
  businessModel: z.string().trim().max(2000).optional().default(""),
  traction: z.string().trim().max(1500).optional().default(""),
  helpNeeded: z.string().trim().max(1500).optional().default(""),
  industry: z.string().trim().min(2).max(64).optional().default("Technology"),
  stage: z
    .enum([
      "idea",
      "research",
      "validation",
      "prototype",
      "mvp",
      "beta",
      "early_traction",
      "launched",
      "growth",
    ])
    .optional()
    .default("idea"),
  pitchType: z
    .enum(["public_showcase", "community_pitch", "private_invite", "live_session"])
    .optional()
    .default("public_showcase"),
  deckUrl: optionalHttpsUrl,
  deckStoragePath: z.string().trim().max(500).nullable().optional(),
  videoUrl: optionalHttpsUrl,
  scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  durationMinutes: z.number().int().min(5).max(240).optional().default(30),
  visibility: z.enum(["public", "members_only", "private"]).optional().default("public"),
  status: z.enum(["draft", "published"]).optional().default("published"),
});

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "pitches_list", 90, 60);
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope") || "discover";
    const industry = url.searchParams.get("industry")?.trim() || "";
    const stage = url.searchParams.get("stage")?.trim() || "";
    const q = url.searchParams.get("q")?.trim().slice(0, 80) || "";

    const session = await getOptionalSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return apiOk([]);

    if (scope === "mine") {
      if (!session) return apiOk([]);
      const { data, error } = await supabase
        .from("pitches")
        .select("*")
        .eq("owner_id", session.userId)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(50);
      if (error) throw mapDatabaseError(error);
      return apiOk(data ?? []);
    }

    let query = supabase
      .from("pitches")
      .select(
        "id, owner_id, startup_id, startup_name, title, one_liner, problem, solution, market_opportunity, business_model, traction, help_needed, industry, stage, pitch_type, deck_url, deck_storage_path, video_url, scheduled_at, duration_minutes, visibility, status, created_at, updated_at",
      )
      .eq("status", "published")
      .is("deleted_at", null);

    if (!session) {
      query = query.eq("visibility", "public");
    } else {
      query = query.in("visibility", ["public", "members_only"]);
    }

    if (scope === "upcoming") {
      query = query.not("scheduled_at", "is", null).gte("scheduled_at", new Date().toISOString());
    }
    if (industry) query = query.eq("industry", industry);
    if (stage) query = query.eq("stage", stage);
    if (q) {
      const safeQ = q.replace(/[%_,()]/g, "");
      if (safeQ) {
        query = query.or(
          `startup_name.ilike.%${safeQ}%,title.ilike.%${safeQ}%,one_liner.ilike.%${safeQ}%,industry.ilike.%${safeQ}%`,
        );
      }
    }

    query =
      scope === "upcoming"
        ? query.order("scheduled_at", { ascending: true }).limit(40)
        : query.order("created_at", { ascending: false }).limit(40);

    const { data, error } = await query;
    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "pitches_create", 20, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 32 * 1024);
    const input = pitchCreateSchema.parse(raw);

    // Enforce ownership prefix so callers cannot reference another user's storage object
    const validDeckPath =
      input.deckStoragePath &&
      input.deckStoragePath.startsWith(`${session.userId}/`) &&
      !input.deckStoragePath.includes("..")
        ? input.deckStoragePath
        : null;

    const { data, error } = await supabase
      .from("pitches")
      .insert({
        owner_id: session.userId,
        startup_id: input.startupId ?? null,
        startup_name: input.startupName,
        title: input.title,
        one_liner: input.oneLiner,
        problem: input.problem,
        solution: input.solution,
        market_opportunity: input.marketOpportunity,
        business_model: input.businessModel,
        traction: input.traction,
        help_needed: input.helpNeeded,
        industry: input.industry,
        stage: input.stage,
        pitch_type: input.pitchType,
        deck_url: input.deckUrl ?? null,
        deck_storage_path: validDeckPath,
        video_url: input.videoUrl ?? null,
        scheduled_at: input.scheduledAt ?? null,
        duration_minutes: input.durationMinutes,
        visibility: input.visibility,
        status: input.status,
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data, 201);
  } catch (err) {
    return apiError(err);
  }
}

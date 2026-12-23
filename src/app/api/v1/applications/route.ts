import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BadRequestError, NotFoundError, mapDatabaseError } from "@/lib/errors";
import { applicationCreateSchema } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "applications_get", 60, 60);
    const { supabase, session } = await requireSession();
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "sent";

    if (scope === "received") {
      // Startups owned by current user
      const { data: myStartups, error: stErr } = await supabase
        .from("startups")
        .select("id")
        .eq("owner_id", session.userId)
        .is("deleted_at", null);
      if (stErr) throw mapDatabaseError(stErr);
      const ids = (myStartups ?? []).map((s) => s.id);
      if (ids.length === 0) return apiOk([]);

      const { data, error } = await supabase
        .from("applications")
        .select(
          "id, startup_id, position_id, applicant_id, pitch, relevant_url, availability_hours_per_week, status, founder_note, created_at, updated_at, startups(id, name, slug), startup_positions(id, title), profiles:applicant_id(id, full_name, username, avatar_url, headline, experience_level)",
        )
        .in("startup_id", ids)
        .order("created_at", { ascending: false });

      if (error) throw mapDatabaseError(error);
      return apiOk(data ?? []);
    }

    const { data, error } = await supabase
      .from("applications")
      .select(
        "id, startup_id, position_id, applicant_id, pitch, relevant_url, availability_hours_per_week, status, founder_note, created_at, updated_at, startups(id, name, slug, industry, stage), startup_positions(id, title)",
      )
      .eq("applicant_id", session.userId)
      .order("created_at", { ascending: false });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "applications_create", 20, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = applicationCreateSchema.parse(raw);

    const { data: startup, error: sErr } = await supabase
      .from("startups")
      .select("id, owner_id, name, status")
      .eq("id", input.startupId)
      .is("deleted_at", null)
      .maybeSingle();

    if (sErr) throw mapDatabaseError(sErr);
    if (!startup || startup.status !== "published") {
      throw new NotFoundError("This startup is not currently accepting applications.");
    }
    if (startup.owner_id === session.userId) {
      throw new BadRequestError("You cannot apply to your own startup.");
    }

    const { data: app, error } = await supabase
      .from("applications")
      .insert({
        startup_id: input.startupId,
        position_id: input.positionId ?? null,
        applicant_id: session.userId,
        pitch: input.pitch,
        relevant_url: input.relevantUrl ?? null,
        availability_hours_per_week: input.availabilityHoursPerWeek ?? null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    // Notify founder safely via service role if available
    const admin = createServiceRoleClient();
    if (admin) {
      await admin.from("notifications").insert({
        user_id: startup.owner_id,
        type: "application_received",
        title: `New application for ${startup.name}`,
        body: `${session.profile?.full_name || "A builder"} applied to join your startup.`,
        href: "/applications",
      });
    }

    return apiOk(app, 201);
  } catch (err) {
    return apiError(err);
  }
}

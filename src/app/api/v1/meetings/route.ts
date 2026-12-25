import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { optionalHttpsUrl } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

const meetingCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  agenda: z.string().trim().max(3000).optional().default(""),
  meetingType: z.enum(["team", "pitch", "co_founder", "interview"]).optional().default("team"),
  provider: z
    .enum(["google_meet", "zoom", "jitsi", "teams", "external_link"])
    .optional()
    .default("google_meet"),
  meetingUrl: optionalHttpsUrl,
  scheduledAt: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().min(5).max(480).optional().default(30),
  timezone: z.string().trim().max(64).optional().default("Asia/Kolkata"),
  capacity: z.number().int().min(1).max(500).nullable().optional(),
  startupId: z.string().uuid().nullable().optional(),
  workspaceId: z.string().uuid().nullable().optional(),
  pitchId: z.string().uuid().nullable().optional(),
  inviteeUserIds: z.array(z.string().uuid()).max(50).optional().default([]),
});

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "meetings_list", 60, 60);
    const { supabase, session } = await requireSession();

    const [{ data: meetings, error }, { data: participations }] = await Promise.all([
      supabase
        .from("meetings")
        .select("*")
        .order("scheduled_at", { ascending: true })
        .limit(100),
      supabase
        .from("meeting_participants")
        .select("meeting_id, rsvp_status")
        .eq("user_id", session.userId),
    ]);

    if (error) throw mapDatabaseError(error);

    const rsvpMap = new Map((participations ?? []).map((p) => [p.meeting_id, p.rsvp_status]));
    const enriched = (meetings ?? []).map((m) => ({
      ...m,
      isHost: m.host_id === session.userId,
      myRsvp: rsvpMap.get(m.id) ?? (m.host_id === session.userId ? "accepted" : null),
    }));

    return apiOk(enriched);
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "meetings_create", 25, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 24 * 1024);
    const input = meetingCreateSchema.parse(raw);

    const { data: created, error } = await supabase
      .from("meetings")
      .insert({
        host_id: session.userId,
        startup_id: input.startupId ?? null,
        workspace_id: input.workspaceId ?? null,
        pitch_id: input.pitchId ?? null,
        title: input.title,
        description: input.description,
        agenda: input.agenda,
        meeting_type: input.meetingType,
        provider: input.provider,
        meeting_url: input.meetingUrl ?? null,
        scheduled_at: input.scheduledAt,
        duration_minutes: input.durationMinutes,
        timezone: input.timezone,
        capacity: input.capacity ?? null,
        status: "scheduled",
      })
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);

    const uniqueInvitees = [...new Set(input.inviteeUserIds.filter((uid) => uid !== session.userId))];
    if (uniqueInvitees.length > 0) {
      await supabase.from("meeting_participants").insert(
        uniqueInvitees.map((uid) => ({
          meeting_id: created.id,
          user_id: uid,
          rsvp_status: "invited",
        })),
      );
    }

    return apiOk({ ...created, isHost: true, myRsvp: "accepted" }, 201);
  } catch (err) {
    return apiError(err);
  }
}

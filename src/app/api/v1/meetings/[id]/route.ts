import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { BadRequestError, ForbiddenError, mapDatabaseError, NotFoundError } from "@/lib/errors";
import { optionalHttpsUrl } from "@/lib/validations/schemas";

export const dynamic = "force-dynamic";

const meetingPatchSchema = z.object({
  status: z.enum(["scheduled", "rescheduled", "cancelled", "completed"]).optional(),
  scheduledAt: z.string().datetime({ offset: true }).optional(),
  meetingUrl: optionalHttpsUrl,
  title: z.string().trim().min(3).max(160).optional(),
  agenda: z.string().trim().max(3000).optional(),
  rsvpStatus: z.enum(["accepted", "declined"]).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "meetings_patch", 40, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid meeting id.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 16 * 1024);
    const input = meetingPatchSchema.parse(raw);

    if (input.rsvpStatus) {
      const { error } = await supabase
        .from("meeting_participants")
        .update({ rsvp_status: input.rsvpStatus })
        .eq("meeting_id", id)
        .eq("user_id", session.userId);
      if (error) throw mapDatabaseError(error);
      return apiOk({ id, rsvpStatus: input.rsvpStatus });
    }

    const { data: existing } = await supabase
      .from("meetings")
      .select("id, host_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Meeting not found.");
    if (existing.host_id !== session.userId) {
      throw new ForbiddenError("Only the meeting host can edit or cancel this meeting.");
    }

    const payload: Record<string, unknown> = {};
    if (input.status !== undefined) payload.status = input.status;
    if (input.scheduledAt !== undefined) payload.scheduled_at = input.scheduledAt;
    if (input.meetingUrl !== undefined) payload.meeting_url = input.meetingUrl;
    if (input.title !== undefined) payload.title = input.title;
    if (input.agenda !== undefined) payload.agenda = input.agenda;

    const { data, error } = await supabase
      .from("meetings")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw mapDatabaseError(error);
    return apiOk(data);
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await enforceRateLimit(request, "meetings_delete", 20, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid meeting id.");

    const { supabase, session } = await requireSession();
    const { data: existing } = await supabase
      .from("meetings")
      .select("id, host_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Meeting not found.");
    if (existing.host_id !== session.userId) {
      throw new ForbiddenError("Only the meeting host can delete this meeting.");
    }

    const { error } = await supabase.from("meetings").delete().eq("id", id);
    if (error) throw mapDatabaseError(error);
    return apiOk({ deleted: true, id });
  } catch (err) {
    return apiError(err);
  }
}

import { apiError, apiOk, enforceRateLimit, isValidUuid, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  mapDatabaseError,
} from "@/lib/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["shortlisted", "accepted", "rejected", "withdrawn"]),
  founderNote: z.string().trim().max(1000).optional().default(""),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await enforceRateLimit(request, "application_decision", 30, 60);
    const { id } = await context.params;
    if (!isValidUuid(id)) throw new BadRequestError("Invalid application identifier.");

    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 8 * 1024);
    const input = patchSchema.parse(raw);

    const { data: app, error: appErr } = await supabase
      .from("applications")
      .select("id, startup_id, applicant_id, status, startups(id, owner_id, name, compensation_model)")
      .eq("id", id)
      .maybeSingle();

    if (appErr) throw mapDatabaseError(appErr);
    if (!app) throw new NotFoundError("Application not found.");

    const startup = Array.isArray(app.startups) ? app.startups[0] : app.startups;
    if (!startup) throw new NotFoundError("Startup not found.");

    const isApplicant = app.applicant_id === session.userId;
    const isFounder = startup.owner_id === session.userId;

    if (input.status === "withdrawn") {
      if (!isApplicant) throw new ForbiddenError();
    } else if (!isFounder) {
      throw new ForbiddenError("Only the startup owner can review applications.");
    }

    const { data: updated, error: updErr } = await supabase
      .from("applications")
      .update({
        status: input.status,
        ...(isFounder ? { founder_note: input.founderNote, decided_at: new Date().toISOString(), decided_by: session.userId } : {}),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) throw mapDatabaseError(updErr);

    // When accepted, create startup membership, workspace (if needed), connection, & notification
    const admin = createServiceRoleClient();
    if (input.status === "accepted" && admin) {
      await admin.from("startup_members").upsert(
        {
          startup_id: startup.id,
          user_id: app.applicant_id,
          role_title: "Builder",
          is_owner: false,
          agreed_compensation_model: startup.compensation_model,
        },
        { onConflict: "startup_id,user_id" },
      );

      // Ensure a dedicated workspace exists for this startup
      let { data: ws } = await admin
        .from("workspaces")
        .select("id")
        .eq("startup_id", startup.id)
        .maybeSingle();

      if (!ws) {
        const { data: createdWs } = await admin
          .from("workspaces")
          .insert({
            startup_id: startup.id,
            name: `${startup.name} Workspace`,
            description: `Collaboration workspace for ${startup.name}.`,
            owner_id: startup.owner_id,
          })
          .select("id")
          .single();
        ws = createdWs;
      }

      if (ws) {
        await admin.from("workspace_members").upsert(
          [
            { workspace_id: ws.id, user_id: startup.owner_id, role: "owner", title: "Founder" },
            { workspace_id: ws.id, user_id: app.applicant_id, role: "member", title: "Team Member", invited_by: startup.owner_id },
          ],
          { onConflict: "workspace_id,user_id" },
        );

        // Ensure team group chat exists and includes both founder & new member
        let { data: teamConv } = await admin
          .from("conversations")
          .select("id")
          .eq("workspace_id", ws.id)
          .eq("type", "team_group")
          .limit(1)
          .maybeSingle();

        if (!teamConv) {
          const { data: createdConv } = await admin
            .from("conversations")
            .insert({
              type: "team_group",
              title: `${startup.name} Team Chat`,
              workspace_id: ws.id,
              created_by: startup.owner_id,
            })
            .select("id")
            .single();
          teamConv = createdConv;
        }

        if (teamConv) {
          await admin.from("conversation_members").upsert(
            [
              { conversation_id: teamConv.id, user_id: startup.owner_id },
              { conversation_id: teamConv.id, user_id: app.applicant_id },
            ],
            { onConflict: "conversation_id,user_id", ignoreDuplicates: true },
          );
        }
      }

      await admin.from("notifications").insert({
        user_id: app.applicant_id,
        type: "application_accepted",
        title: `Accepted to ${startup.name}`,
        body: "You have been added to the team workspace. Start collaborating now.",
        href: ws ? `/workspaces/${ws.id}` : "/workspaces",
      });
    } else if (isFounder && admin && (input.status === "rejected" || input.status === "shortlisted")) {
      await admin.from("notifications").insert({
        user_id: app.applicant_id,
        type: `application_${input.status}`,
        title: `Application ${input.status} for ${startup.name}`,
        body: input.founderNote ? "The founder included a note with this update." : "Check your applications page for details.",
        href: "/applications",
      });
    }

    return apiOk(updated);
  } catch (err) {
    return apiError(err);
  }
}

import { z } from "zod";
import { apiError, apiOk, enforceRateLimit, readJsonBody } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isChatEncryptionEnabled } from "@/lib/security/chat-crypto";
import { BadRequestError, ForbiddenError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const createConversationBodySchema = z.union([
  z.object({
    type: z.literal("group"),
    title: z.string().trim().min(2, "Group name must be at least 2 characters.").max(120),
    memberIds: z.array(z.string().uuid()).min(1, "Select at least 1 member.").max(49),
  }),
  z.object({
    type: z.literal("direct").optional(),
    recipientId: z.string().uuid(),
  }),
]);

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "conversations_get", 60, 60);
    const { supabase, session } = await requireSession();
    const admin = createServiceRoleClient();

    // Auto-provision & sync:
    // 1. Open Community Lounge (available free to every signed-in Vestrio member)
    // 2. Private Team Group for every workspace the user belongs to
    if (admin) {
      let { data: community } = await admin
        .from("conversations")
        .select("id")
        .eq("type", "community")
        .limit(1)
        .maybeSingle();

      if (!community) {
        const { data: created } = await admin
          .from("conversations")
          .insert({
            type: "community",
            title: "Vestrio Community",
            created_by: session.userId,
          })
          .select("id")
          .maybeSingle();
        community = created ?? null;
        if (!community) {
          const retry = await admin
            .from("conversations")
            .select("id")
            .eq("type", "community")
            .limit(1)
            .maybeSingle();
          community = retry.data ?? null;
        }
      }

      if (community) {
        await admin.from("conversation_members").upsert(
          { conversation_id: community.id, user_id: session.userId },
          { onConflict: "conversation_id,user_id", ignoreDuplicates: true },
        );
      }

      const { data: myWorkspaces } = await supabase
        .from("workspace_members")
        .select("workspace_id, workspaces(id, name)")
        .eq("user_id", session.userId);

      for (const wm of myWorkspaces ?? []) {
        const ws = Array.isArray(wm.workspaces) ? wm.workspaces[0] : wm.workspaces;
        if (!ws) continue;

        let { data: teamConv } = await admin
          .from("conversations")
          .select("id")
          .eq("workspace_id", ws.id)
          .eq("type", "team_group")
          .limit(1)
          .maybeSingle();

        if (!teamConv) {
          const { data: createdTeam } = await admin
            .from("conversations")
            .insert({
              type: "team_group",
              title: `${ws.name} Team Chat`,
              workspace_id: ws.id,
              created_by: session.userId,
            })
            .select("id")
            .maybeSingle();
          teamConv = createdTeam ?? null;
        }

        if (teamConv) {
          await admin.from("conversation_members").upsert(
            { conversation_id: teamConv.id, user_id: session.userId },
            { onConflict: "conversation_id,user_id", ignoreDuplicates: true },
          );
        }
      }
    }

    const { data: memberships, error: mErr } = await supabase
      .from("conversation_members")
      .select("conversation_id, last_read_at, is_muted")
      .eq("user_id", session.userId);

    if (mErr) throw mapDatabaseError(mErr);
    if (!memberships || memberships.length === 0) {
      return apiOk([], 200, {
        encryption: isChatEncryptionEnabled() ? "aes-256-gcm" : "tls-only",
      });
    }

    const convIds = memberships.map((m) => m.conversation_id);
    const { data: conversations, error: cErr } = await supabase
      .from("conversations")
      .select(
        "id, type, title, workspace_id, last_message_at, created_at, conversation_members(user_id, profiles(id, full_name, username, avatar_url, headline))",
      )
      .in("id", convIds)
      .order("last_message_at", { ascending: false, nullsFirst: false });

    if (cErr) throw mapDatabaseError(cErr);

    const readMap = new Map(memberships.map((m) => [m.conversation_id, m.last_read_at]));
    const formatted = (conversations ?? []).map((conv) => ({
      ...conv,
      memberCount: conv.conversation_members?.length ?? 0,
      myLastReadAt: readMap.get(conv.id) ?? null,
    }));

    return apiOk(formatted, 200, {
      encryption: isChatEncryptionEnabled() ? "aes-256-gcm" : "tls-only",
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "conversations_create", 25, 60);
    const { supabase, session } = await requireSession();
    const raw = await readJsonBody(request, 8 * 1024);
    const input = createConversationBodySchema.parse(raw);

    const admin = createServiceRoleClient();
    if (!admin) {
      throw new ForbiddenError("Messaging service configuration is incomplete. Please contact support.");
    }

    if ("memberIds" in input) {
      const uniqueMembers = [...new Set([session.userId, ...input.memberIds])];
      if (uniqueMembers.length < 2) {
        throw new BadRequestError("Add at least one other member to create a group.");
      }

      const { data: created, error: convErr } = await admin
        .from("conversations")
        .insert({
          type: "group",
          title: input.title,
          created_by: session.userId,
        })
        .select("*")
        .single();

      if (convErr) throw mapDatabaseError(convErr);

      const { error: membersErr } = await admin.from("conversation_members").insert(
        uniqueMembers.map((uid) => ({
          conversation_id: created.id,
          user_id: uid,
          ...(uid === session.userId ? { last_read_at: new Date().toISOString() } : {}),
        })),
      );
      if (membersErr) throw mapDatabaseError(membersErr);

      return apiOk(created, 201);
    }

    if (input.recipientId === session.userId) {
      throw new BadRequestError("Cannot start a conversation with yourself.");
    }

    const { data: blocked } = await supabase.rpc("is_blocked_pair", {
      user_a: session.userId,
      user_b: input.recipientId,
    });
    if (blocked) throw new ForbiddenError("Messaging is blocked between these accounts.");

    const { data: myConvs } = await admin
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", session.userId);

    const myConvIds = (myConvs ?? []).map((c) => c.conversation_id);
    if (myConvIds.length > 0) {
      const { data: shared } = await admin
        .from("conversation_members")
        .select("conversation_id, conversations!inner(id, type)")
        .eq("user_id", input.recipientId)
        .in("conversation_id", myConvIds);

      const existingDirect = (shared ?? []).find((row) => {
        const c = Array.isArray(row.conversations) ? row.conversations[0] : row.conversations;
        return c?.type === "direct";
      });
      if (existingDirect) {
        return apiOk({ id: existingDirect.conversation_id, reused: true });
      }
    }

    const { data: created, error: convErr } = await admin
      .from("conversations")
      .insert({
        type: "direct",
        created_by: session.userId,
      })
      .select("*")
      .single();

    if (convErr) throw mapDatabaseError(convErr);

    const { error: membersErr } = await admin.from("conversation_members").insert([
      { conversation_id: created.id, user_id: session.userId, last_read_at: new Date().toISOString() },
      { conversation_id: created.id, user_id: input.recipientId },
    ]);
    if (membersErr) throw mapDatabaseError(membersErr);

    return apiOk(created, 201);
  } catch (err) {
    return apiError(err);
  }
}

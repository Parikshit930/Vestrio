import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppRole, ProfileRow } from "@/lib/supabase/types";
import { ForbiddenError, ServiceUnavailableError, UnauthorizedError } from "@/lib/errors";

export interface AuthenticatedContext {
  userId: string;
  email: string | null;
  aal: string | null;
  roles: AppRole[];
  profile: ProfileRow | null;
}

/**
 * Fast cookie presence check to avoid wasting network round-trips to Supabase Auth
 * on anonymous public page views (cuts unauthenticated TTFB by 5-10x).
 */
async function hasSupabaseAuthCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
}

export const getOptionalSession = cache(async (): Promise<AuthenticatedContext | null> => {
  if (!(await hasSupabaseAuthCookie())) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const [{ data: roleRows }, { data: profileRow }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id).is("revoked_at", null),
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
  ]);

  const roles: AppRole[] =
    roleRows && roleRows.length > 0 ? roleRows.map((r) => r.role as AppRole) : ["user"];

  return {
    userId: user.id,
    email: user.email ?? null,
    aal: null,
    roles,
    profile: (profileRow as ProfileRow | null) ?? null,
  };
});

export async function requireSession(): Promise<{
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>;
  session: AuthenticatedContext;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new ServiceUnavailableError("Authentication service is not configured yet.");
  }

  const session = await getOptionalSession();
  if (!session) {
    throw new UnauthorizedError();
  }

  if (session.profile?.account_status === "banned" || session.profile?.account_status === "suspended") {
    throw new ForbiddenError("Your account is currently restricted. Contact support for assistance.");
  }

  return { supabase, session };
}

export async function requireRoles(
  allowed: AppRole[],
  options: { requireMfa?: boolean } = {},
) {
  const ctx = await requireSession();
  const hasRole = ctx.session.roles.some((role) => allowed.includes(role));
  if (!hasRole) {
    throw new ForbiddenError("Insufficient permissions for this resource.");
  }

  const enforceMfa = options.requireMfa ?? process.env.REQUIRE_ADMIN_MFA !== "false";

  if (enforceMfa) {
    const aalResult = await ctx.supabase.auth.mfa
      .getAuthenticatorAssuranceLevel()
      .catch(() => ({ data: null }));
    const aal = aalResult?.data?.currentLevel ?? null;
    ctx.session.aal = aal;
    if (aal !== "aal2") {
      throw new ForbiddenError(
        "Multi-factor authentication (AAL2) is required to access privileged administrative controls.",
      );
    }
  }

  return ctx;
}

export function isStaffRole(roles: AppRole[]): boolean {
  return roles.some((r) => r === "moderator" || r === "support" || r === "admin" || r === "super_admin");
}

export function isAdminRole(roles: AppRole[]): boolean {
  return roles.some((r) => r === "admin" || r === "super_admin");
}

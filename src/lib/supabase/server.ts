import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv } from "@/lib/config/env";

/**
 * Server Component / Route Handler Supabase client using @supabase/ssr cookies.
 * Uses the anon/publishable key so PostgreSQL Row Level Security is ALWAYS enforced.
 */
export async function createServerSupabaseClient() {
  const env = getPublicSupabaseEnv();
  if (!env.configured) {
    return null;
  }

  const cookieStore = await cookies();
  const forceSecure = process.env.FORCE_SECURE_COOKIES === "true" || process.env.NODE_ENV === "production";

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: forceSecure,
              path: "/",
            });
          }
        } catch {
          // Called from a Server Component where mutating cookies is not allowed.
          // proxy.ts refreshes sessions on every request.
        }
      },
    },
  });
}

/**
 * Trusted server-only service-role client.
 * Use ONLY for tightly scoped backend operations (audit logging, role verification,
 * transactional cross-user updates) AFTER verifying caller identity & authorization.
 */
export function createServiceRoleClient() {
  const env = getPublicSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!env.configured || !serviceKey || serviceKey.includes("YOUR_SUPABASE_")) {
    return null;
  }
  return createSupabaseAdminClient(env.url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

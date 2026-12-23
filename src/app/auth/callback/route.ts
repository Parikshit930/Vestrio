import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/security/urls";
import { enforceRateLimit } from "@/lib/api/response";
import { logStructured } from "@/lib/security/audit";

/**
 * Supabase Google OAuth PKCE Callback Handler
 * - Exchanges authorization code for a secure HttpOnly session cookie.
 * - Strictly sanitizes the `next` redirect parameter to prevent open redirects.
 * - Routes brand-new users directly to /onboarding and existing users to /dashboard.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");
  const safeNext = sanitizeRedirectPath(url.searchParams.get("next"), "/dashboard");

  try {
    await enforceRateLimit(request, "oauth_callback", 30, 60);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=rate_limited`);
  }

  if (errorParam) {
    logStructured("warn", "oauth_callback_provider_error", { errorParam });
    return NextResponse.redirect(`${origin}/login?error=oauth_denied`);
  }

  if (!code || code.length > 512) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=not_configured`);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    logStructured("warn", "oauth_exchange_failed", { code: error.code });
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=session_missing`);
  }

  // Check whether user finished onboarding
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed, account_status")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.account_status === "banned" || profile?.account_status === "suspended") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=account_restricted`);
  }

  if (!profile?.onboarding_completed) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { VestrioAuthExperience } from "@/components/auth/vestrio-auth-experience";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { brandConfig } from "@/lib/config/brand";
import { isSupabaseConfigured } from "@/lib/config/env";
import { getOptionalSession } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/security/urls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description: `Sign in to ${brandConfig.name} with Google or email and password.`,
};

const ERROR_MESSAGES: Record<string, string> = {
  oauth_denied: "Google sign-in was cancelled or denied. You can try again whenever you're ready.",
  missing_code: "Authorization code was missing from the callback. Please retry sign-in.",
  not_configured: "Supabase / OAuth environment variables are not configured yet.",
  auth_failed: "Unable to verify the sign-in response. Please try again.",
  session_missing: "Could not establish a secure session cookie. Please check cookie settings and retry.",
  account_restricted: "This account is currently restricted. Contact support via /contact for assistance.",
  rate_limited: "Too many sign-in attempts. Please wait a minute and try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; switch?: string }>;
}) {
  const session = await getOptionalSession();
  const params = await searchParams;
  const safeNext = sanitizeRedirectPath(params.next, "/");
  const isSwitch = params.switch === "1";

  if (session && !isSwitch) {
    redirect(session.profile?.onboarding_completed ? safeNext : "/onboarding");
  }

  const configured = isSupabaseConfigured();
  const errorMsg = params.error ? ERROR_MESSAGES[params.error] || "Sign-in failed. Please retry." : null;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[var(--bg)]">
      {/* Minimal floating top bar so the reel-style auth card stays full-focus */}
      <header className="relative z-20 flex w-full items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/home"
          className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-lime/60"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-lime" />
          Home
        </Link>
        <ThemeToggle />
      </header>

      <main className="vestrio-grid vestrio-glow relative flex flex-1 flex-col items-center justify-center gap-4 px-4 pb-10 pt-2 sm:py-8">
        <VestrioAuthExperience
          nextPath={safeNext}
          initialError={errorMsg}
          supabaseConfigured={configured}
        />
        <p className="max-w-sm text-center text-[11px] leading-relaxed text-[var(--muted)]">
          Using 2 accounts at the same time on 1 laptop? Open the second account in an{" "}
          <strong className="text-[var(--fg)]">Incognito / Private window</strong> or another browser profile.
        </p>
      </main>
    </div>
  );
}

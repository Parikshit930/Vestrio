import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck, Lock, Sparkles, AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent } from "@/components/ui/card";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { VestrioLogo } from "@/components/brand/vestrio-logo";
import { brandConfig } from "@/lib/config/brand";
import { isSupabaseConfigured } from "@/lib/config/env";
import { getOptionalSession } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/security/urls";

export const metadata: Metadata = {
  title: "Sign In",
  description: `Continue with Google to access ${brandConfig.name}.`,
};

const ERROR_MESSAGES: Record<string, string> = {
  oauth_denied: "Google sign-in was cancelled or denied. You can try again whenever you're ready.",
  missing_code: "Authorization code was missing from the callback. Please retry sign-in.",
  not_configured:
    "Supabase / Google OAuth environment variables are not configured yet. Follow docs/SUPABASE_SETUP.md to connect your project.",
  auth_failed: "Unable to verify the sign-in response. Please try again.",
  session_missing: "Could not establish a secure session cookie. Please check cookie settings and retry.",
  account_restricted: "This account is currently restricted. Contact support via /contact for assistance.",
  rate_limited: "Too many sign-in attempts. Please wait a minute and try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const session = await getOptionalSession();
  const params = await searchParams;
  const safeNext = sanitizeRedirectPath(params.next, "/dashboard");

  if (session) {
    redirect(session.profile?.onboarding_completed ? safeNext : "/onboarding");
  }

  const configured = isSupabaseConfigured();
  const errorMsg = params.error ? ERROR_MESSAGES[params.error] || "Sign-in failed. Please retry." : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="vestrio-grid vestrio-glow flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <Card className="border-[var(--border)] bg-[var(--surface)]/95 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <CardContent className="p-8">
              <div className="flex flex-col items-center text-center">
                <VestrioLogo size="lg" showText={false} />
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
                  Welcome to {brandConfig.name}
                </h1>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  One simple sign-in for both founders and builders. New here? Your account is set up
                  automatically.
                </p>
              </div>

              {errorMsg ? (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs leading-relaxed text-danger"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              {!configured ? (
                <div className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs leading-relaxed text-[var(--fg)]">
                  <strong className="text-warning">Setup required:</strong> Add{" "}
                  <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to enable
                  live Google authentication.
                </div>
              ) : null}

              <div className="mt-7">
                <GoogleAuthButton nextPath={safeNext} className="w-full" />
              </div>

              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                  or with email
                </span>
                <span className="h-px flex-1 bg-[var(--border)]" />
              </div>

              <EmailAuthForm nextPath={safeNext} />

              <div className="mt-6 space-y-2.5 border-t border-[var(--border)] pt-5 text-xs text-[var(--muted)]">
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-lime" />
                  <span>Only minimal scopes requested: openid, email, profile.</span>
                </p>
                <p className="flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-lime" />
                  <span>Secure PKCE flow with HttpOnly session cookies (no localStorage tokens).</span>
                </p>
                <p className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-lime" />
                  <span>No Gmail, Drive, or Contacts access ever requested.</span>
                </p>
              </div>

              <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--muted)]">
                By continuing, you acknowledge our draft{" "}
                <Link href="/terms" className="underline hover:text-[var(--fg)]">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="underline hover:text-[var(--fg)]">
                  Privacy Policy
                </Link>
                . 18+ eligibility is confirmed during onboarding.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

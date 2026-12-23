import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { VestrioAuthExperience } from "@/components/auth/vestrio-auth-experience";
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
      <main className="vestrio-grid vestrio-glow flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
        <VestrioAuthExperience
          nextPath={safeNext}
          initialError={errorMsg}
          supabaseConfigured={configured}
        />
      </main>
      <Footer />
    </div>
  );
}

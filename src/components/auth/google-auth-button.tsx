"use client";

import * as React from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";

interface GoogleAuthButtonProps {
  nextPath?: string;
  label?: string;
  className?: string;
  size?: "md" | "lg";
}

export function GoogleAuthButton({
  nextPath = "/dashboard",
  label = "Continue with Google",
  className,
  size = "lg",
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError(
          "Supabase credentials are not configured yet. Follow docs/SUPABASE_SETUP.md and docs/GOOGLE_OAUTH_SETUP.md to enable Google sign-in.",
        );
        setLoading(false);
        return;
      }

      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          scopes: "openid email profile",
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setError("Could not start Google sign-in. Please check your OAuth configuration and try again.");
        setLoading(false);
      }
    } catch {
      setError("Unexpected error starting sign-in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <Button
        type="button"
        variant="lime"
        size={size}
        onClick={handleGoogleSignIn}
        disabled={loading}
        className={className}
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#0B1020"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
        )}
        <span>{loading ? "Connecting to Google..." : label}</span>
      </Button>

      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-left text-xs leading-relaxed text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}

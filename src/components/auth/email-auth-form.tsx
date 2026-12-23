"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Mail, Lock, CheckCircle2, AlertCircle, User } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Mode = "signin" | "signup" | "forgot";

interface EmailAuthFormProps {
  nextPath?: string;
}

export function EmailAuthForm({ nextPath = "/dashboard" }: EmailAuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = React.useState<Mode>("signin");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode !== "forgot" && password.length < (mode === "signup" ? 10 : 6)) {
      setError(
        mode === "signup"
          ? "Please choose a stronger password (at least 10 characters)."
          : "Please enter your password.",
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError("Authentication service is not configured yet.");
        return;
      }

      if (mode === "signin") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError || !data.user) {
          // Generic error prevents account enumeration
          setError("Invalid email or password. If you signed up with Google, use Continue with Google above.");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .maybeSingle();

        router.push(profile?.onboarding_completed ? nextPath : "/onboarding");
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const redirectTo = new URL("/auth/confirm", window.location.origin);
        redirectTo.searchParams.set("next", "/onboarding");

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: redirectTo.toString(),
            data: {
              full_name: fullName.trim().slice(0, 120),
            },
          },
        });

        if (signUpError) {
          setError("Unable to complete signup. Please verify your details or try signing in.");
          return;
        }

        // If Supabase email confirmation is disabled, user receives an active session immediately
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
          return;
        }

        setNotice(
          "If this email is eligible, a verification link has been sent. Please check your inbox and spam folder to activate your account.",
        );
        setPassword("");
        return;
      }

      // Forgot password
      const resetRedirect = new URL("/auth/confirm", window.location.origin);
      resetRedirect.searchParams.set("next", "/reset-password");

      await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: resetRedirect.toString(),
      });

      // Always show identical success message (account enumeration protection)
      setNotice(
        "If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.",
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={`rounded-lg py-2 transition-colors cursor-pointer ${
            mode === "signin"
              ? "bg-[var(--surface)] text-[var(--fg)] shadow-xs"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`rounded-lg py-2 transition-colors cursor-pointer ${
            mode === "signup"
              ? "bg-[var(--surface)] text-[var(--fg)] shadow-xs"
              : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {mode === "signup" ? (
          <div>
            <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                id="auth-fullname"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="pl-9"
                maxLength={120}
              />
            </div>
          </div>
        ) : null}

        <div>
          <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="pl-9"
            />
          </div>
        </div>

        {mode !== "forgot" ? (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="auth-password" className="text-xs font-medium text-[var(--muted)]">
                Password
              </label>
              {mode === "signin" ? (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-[11px] font-medium text-lime hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              ) : null}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 10 characters" : "Enter your password"}
                className="pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs leading-relaxed text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 p-3 text-xs leading-relaxed text-success"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        <Button type="submit" variant="secondary" size="lg" disabled={loading} className="w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {mode === "signin"
            ? "Sign in with Email"
            : mode === "signup"
              ? "Create Account"
              : "Send Reset Link"}
        </Button>

        {mode === "forgot" ? (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="w-full text-center text-xs text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            Back to sign in
          </button>
        ) : null}
      </form>
    </div>
  );
}

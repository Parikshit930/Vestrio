"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, Mail, Lock, User, Check, AlertCircle } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { brandConfig } from "@/lib/config/brand";
import { VestrioLogo } from "@/components/brand/vestrio-logo";

type AuthMode = "signin" | "signup" | "forgot";
type VisualState = "idle" | "sending" | "checking" | "success" | "error";

interface VestrioAuthExperienceProps {
  nextPath?: string;
  initialError?: string | null;
  supabaseConfigured?: boolean;
}

const BOX_INDICES = [0, 1, 2, 3, 4, 5] as const;

/**
 * Compact sealed envelope badge wearing the real Vestrio V-mark,
 * displayed while sending a password reset link.
 */
function SealedEnvelopeBadge() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.78, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85, y: -8 }}
      transition={{ type: "spring", stiffness: 220, damping: 24, mass: 0.9 }}
      className="relative mx-auto flex h-16 w-24 items-center justify-center rounded-2xl border border-[#6EE7B7]/50 bg-gradient-to-br from-[#14B8A6]/80 via-[#0F4C4C] to-[#071112] shadow-2xl shadow-[#2DD4BF]/30"
      aria-hidden="true"
    >
      <svg viewBox="0 0 96 64" className="absolute inset-0 h-full w-full">
        <path
          d="M4 8 L48 36 L92 8"
          fill="none"
          stroke="#99F6E4"
          strokeWidth="2"
          strokeOpacity="0.7"
        />
      </svg>
      <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#071112] shadow-md ring-2 ring-[#6EE7B7]/70">
        <svg viewBox="0 0 64 64" fill="none" className="h-4 w-4">
          <path d="M16 18L29.2 46H34.8L48 18H40.6L32 37.2L23.4 18H16Z" fill="#6EE7B7" />
          <circle cx="32" cy="18" r="3.5" fill="#F2F7F7" />
        </svg>
      </span>
    </motion.div>
  );
}

/**
 * 6-element morphing sequence:
 * - "checking": 6 horizontal pills curl into a rotating 6-petal Glacier Teal pinwheel
 * - "error": petals unwind back into 6 crimson horizontal bars with a tactile shake
 * - "success": petals coalesce inward into a scalloped Glacier Teal badge with a crisp checkmark
 */
function MorphingAuthIndicator({ state }: { state: VisualState }) {
  if (state === "idle" || state === "sending") return null;

  if (state === "success") {
    return (
      <motion.div
        initial={{ scale: 0.45, opacity: 0, rotate: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 250, damping: 18 }}
        className="mx-auto flex h-20 w-20 items-center justify-center"
        aria-label="Success"
      >
        <div className="relative flex h-16 w-16 items-center justify-center">
          {BOX_INDICES.map((i) => (
            <motion.span
              key={i}
              initial={{
                x: Math.cos((i * Math.PI) / 3) * 26,
                y: Math.sin((i * Math.PI) / 3) * 26,
                scale: 0.35,
                opacity: 0,
              }}
              animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              transition={{
                delay: i * 0.025,
                type: "spring",
                stiffness: 260,
                damping: 20,
              }}
              className="absolute h-11 w-11 rounded-[14px] bg-gradient-to-br from-[#6EE7B7] via-[#2DD4BF] to-[#0D9488] shadow-lg shadow-[#2DD4BF]/25"
              style={{ rotate: `${i * 30}deg` }}
            />
          ))}
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.16, type: "spring", stiffness: 340, damping: 18 }}
            className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#071112] text-[#6EE7B7]"
          >
            <Check className="h-5 w-5 stroke-[3]" />
          </motion.span>
        </div>
      </motion.div>
    );
  }

  if (state === "error") {
    return (
      <motion.div
        initial={{ opacity: 0.4, y: -6 }}
        animate={{ opacity: 1, y: 0, x: [0, -10, 10, -6, 6, 0] }}
        transition={{ duration: 0.48, ease: "easeInOut" }}
        className="mx-auto flex items-center justify-center gap-2 py-2"
        aria-label="Sign-in error"
      >
        {BOX_INDICES.map((i) => (
          <motion.span
            key={i}
            initial={{
              rotate: i * 30 - 75,
              scaleY: 1.5,
            }}
            animate={{
              rotate: 0,
              scaleY: 1,
            }}
            transition={{ duration: 0.36, delay: i * 0.02, ease: [0.22, 1, 0.36, 1] }}
            className="h-2.5 w-7 rounded-full border border-danger/80 bg-danger/20"
          />
        ))}
      </motion.div>
    );
  }

  // "checking": 6 bars curl smoothly into a rotating 6-petal pinwheel spinner
  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center" aria-label="Checking">
      <div className="animate-pinwheel relative h-14 w-14">
        {BOX_INDICES.map((i) => (
          <motion.span
            key={i}
            initial={{
              x: (i - 2.5) * 14,
              y: 0,
              rotate: 0,
              scale: 0.85,
              opacity: 0.6,
            }}
            animate={{
              x: 0,
              y: 0,
              rotate: i * 60,
              scale: 1,
              opacity: 0.45 + (i / 6) * 0.55,
            }}
            transition={{
              duration: 0.42,
              delay: i * 0.02,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute left-1/2 top-1/2 h-5 w-2.5 -ml-[5px] -mt-[10px] rounded-full bg-gradient-to-b from-[#6EE7B7] via-[#2DD4BF] to-[#0D9488]"
            style={{ transformOrigin: "50% 100%" }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 120fps GPU-composited layered organic wave header featuring the Vestrio logo.
 */
function AnimatedWaveHeader({
  mode,
  visualState,
}: {
  mode: AuthMode;
  visualState: VisualState;
}) {
  const showEnvelope = mode === "forgot" && visualState === "sending";

  const headerTitle =
    mode === "signup"
      ? "Join Vestrio"
      : mode === "forgot"
        ? visualState === "success"
          ? "Check your inbox"
          : "Reset password"
        : "Welcome Back";

  const headerSubtitle =
    mode === "signup"
      ? "Build beyond ideas with a real team."
      : mode === "forgot"
        ? visualState === "success"
          ? "Open the reset link we sent to continue."
          : "Enter your email to receive a password reset link."
        : "Pick up right where you left off.";

  return (
    <div className="relative h-52 overflow-hidden bg-[#071112] sm:h-56">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 70% 18%, rgba(45, 212, 191, 0.34), rgba(15, 76, 76, 0.28) 55%, rgba(7, 17, 18, 0.98) 100%)",
        }}
      />

      <svg
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="animate-wave-slow pointer-events-none absolute inset-y-0 left-0 h-full w-[140%]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vestrioWaveC" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#99F6E4" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.18" />
          </linearGradient>
        </defs>
        <path
          d="M0,44 C180,104 340,6 560,60 C780,114 960,16 1200,52 L1200,240 L0,240 Z"
          fill="url(#vestrioWaveC)"
        />
      </svg>

      <svg
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="animate-wave-reverse pointer-events-none absolute inset-y-0 left-0 h-full w-[140%]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vestrioWaveA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0D282A" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#0F4C4C" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.62" />
          </linearGradient>
        </defs>
        <path
          d="M0,88 C210,32 420,136 660,74 C900,18 1050,114 1200,72 L1200,240 L0,240 Z"
          fill="url(#vestrioWaveA)"
        />
      </svg>

      <svg
        viewBox="0 0 1200 240"
        preserveAspectRatio="none"
        className="animate-wave-slow pointer-events-none absolute inset-y-0 left-0 h-full w-[140%]"
        style={{ animationDuration: "18s" }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vestrioWaveB" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#091C1E" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#0E3839" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0.52" />
          </linearGradient>
        </defs>
        <path
          d="M0,128 C260,164 490,88 760,128 C990,160 1090,104 1200,122 L1200,240 L0,240 Z"
          fill="url(#vestrioWaveB)"
        />
      </svg>

      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative z-10 flex items-center justify-between px-6 pt-5"
      >
        <Link href="/home" className="focus-visible:rounded-lg">
          <VestrioLogo size="md" className="[&_span]:!text-[#F2F7F7]" />
        </Link>
        <span className="rounded-full border border-[#6EE7B7]/35 bg-[#071112]/65 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6EE7B7] backdrop-blur-sm">
          {brandConfig.launchMarket}
        </span>
      </motion.div>

      <div className="relative z-10 flex h-[calc(100%-3.5rem)] flex-col justify-end px-6 pb-9">
        <AnimatePresence mode="wait">
          {showEnvelope ? (
            <motion.div
              key="envelope-hero"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col items-center text-center"
            >
              <SealedEnvelopeBadge />
              <p className="mt-2.5 font-display text-sm font-semibold text-[#99F6E4]">
                Sending reset link...
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={`${mode}-${visualState === "success" ? "success" : "base"}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="text-left"
            >
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#F2F7F7] sm:text-[1.75rem]">
                {headerTitle}
              </h1>
              <p className="mt-1 text-xs text-[#C5D8D8] sm:text-sm">
                {headerSubtitle}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <svg
        viewBox="0 0 600 44"
        preserveAspectRatio="none"
        className="absolute bottom-[-1px] left-0 right-0 h-9 w-full"
        aria-hidden="true"
      >
        <path
          d="M0,30 C190,48 370,0 600,18 L600,44 L0,44 Z"
          fill="var(--surface-solid)"
        />
      </svg>
    </div>
  );
}

export function VestrioAuthExperience({
  nextPath = "/",
  initialError = null,
  supabaseConfigured = true,
}: VestrioAuthExperienceProps) {
  const router = useRouter();
  const [mode, setMode] = React.useState<AuthMode>("signin");
  const [visualState, setVisualState] = React.useState<VisualState>(initialError ? "error" : "idle");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(initialError);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = React.useState(false);

  const isBusy =
    visualState === "sending" ||
    visualState === "checking" ||
    googleBusy;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setVisualState("idle");
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setGoogleBusy(true);
    setVisualState("checking");
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setVisualState("error");
        setError("Authentication service is not configured yet.");
        setGoogleBusy(false);
        return;
      }

      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          scopes: "openid email profile",
          queryParams: { prompt: "select_account" },
        },
      });

      if (oauthError) {
        setVisualState("error");
        setError("Could not start Google sign-in. Please try again.");
        setGoogleBusy(false);
      }
    } catch {
      setVisualState("error");
      setError("Unexpected error starting Google sign-in.");
      setGoogleBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setVisualState("error");
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      setVisualState("sending");
      try {
        const supabase = createBrowserSupabaseClient();
        if (!supabase) {
          setVisualState("error");
          setError("Authentication service is not configured yet.");
          return;
        }

        const resetRedirect = new URL("/auth/confirm", window.location.origin);
        resetRedirect.searchParams.set("next", "/reset-password");

        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: resetRedirect.toString(),
        });

        // Identical message regardless of account existence (enumeration protection)
        setVisualState("success");
        setNotice(
          "If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.",
        );
      } catch {
        setVisualState("error");
        setError("Network error while sending reset link. Please try again.");
      }
      return;
    }

    if (password.length < (mode === "signup" ? 10 : 6)) {
      setVisualState("error");
      setError(
        mode === "signup"
          ? "Choose a stronger password (at least 10 characters)."
          : "Please enter your password.",
      );
      return;
    }

    setVisualState("checking");

    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setVisualState("error");
        setError("Authentication service is not configured yet.");
        return;
      }

      if (mode === "signin") {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError || !data.user) {
          setVisualState("error");
          setError("Invalid email or password. If you signed up with Google, tap Continue with Google.");
          return;
        }

        setVisualState("success");
        setNotice("Signed in! Opening your home page...");

        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .maybeSingle();

        window.setTimeout(() => {
          router.replace(profile?.onboarding_completed ? nextPath : "/onboarding");
          router.refresh();
        }, 700);
        return;
      }

      // Sign up
      const redirectTo = new URL("/auth/confirm", window.location.origin);
      redirectTo.searchParams.set("next", "/onboarding");

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectTo.toString(),
          data: { full_name: fullName.trim().slice(0, 120) },
        },
      });

      if (signUpError) {
        setVisualState("error");
        setError("Could not complete signup. Please check your details or sign in instead.");
        return;
      }

      setVisualState("success");
      if (data.session) {
        setNotice("Account created! Taking you to onboarding...");
        window.setTimeout(() => {
          router.replace("/onboarding");
          router.refresh();
        }, 700);
        return;
      }

      setNotice(
        "If this email is eligible, a verification link has been sent. Check your inbox and spam folder.",
      );
      setPassword("");
    } catch {
      setVisualState("error");
      setError("Network error. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[430px] overflow-hidden rounded-[30px] border border-[var(--border)] bg-[var(--surface-solid)] shadow-[0_28px_80px_-24px_rgba(0,0,0,0.68)]"
    >
      <AnimatedWaveHeader mode={mode} visualState={visualState} />

      <div className="px-6 pb-7 pt-3 sm:px-8">
        {!supabaseConfigured ? (
          <div className="mb-4 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-[var(--fg)]">
            <strong className="text-warning">Setup required:</strong> Configure Supabase environment
            variables in <code>.env.local</code>.
          </div>
        ) : null}

        <AnimatePresence mode="wait">
          {visualState === "checking" || visualState === "error" || visualState === "success" ? (
            <motion.div
              key={visualState}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="mb-4 overflow-hidden text-center"
            >
              <MorphingAuthIndicator state={visualState} />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.form
            key={mode}
            onSubmit={handleEmailSubmit}
            initial={{ opacity: 0, x: mode === "signup" ? 16 : mode === "forgot" ? 12 : -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.26, ease: "easeOut" }}
            className="space-y-4"
            noValidate
          >
            {mode === "signup" ? (
              <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 transition-colors focus-within:border-lime">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lime/15 text-lime">
                  <User className="h-3.5 w-3.5" />
                </span>
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  maxLength={120}
                  className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/75 focus:outline-none"
                />
              </div>
            ) : null}

            <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 transition-colors focus-within:border-lime">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lime/15 text-lime">
                <Mail className="h-3.5 w-3.5" />
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                aria-label="Email address"
                className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/75 focus:outline-none"
              />
            </div>

            {mode !== "forgot" ? (
              <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 transition-colors focus-within:border-lime">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lime/15 text-lime">
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "Password (min 10 chars)" : "Password"}
                  aria-label="Password"
                  className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/75 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            ) : null}

            {mode === "signin" ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => switchMode("forgot")}
                  className="text-xs font-semibold text-lime hover:underline disabled:opacity-60 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            ) : null}

            {error ? (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs leading-relaxed text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            ) : null}

            {notice ? (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-success/30 bg-success/10 p-3 text-xs leading-relaxed text-success"
              >
                {notice}
              </motion.div>
            ) : null}

            <motion.button
              type="submit"
              disabled={isBusy}
              whileTap={{ scale: 0.98 }}
              className="mt-1 flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] font-display text-sm font-bold text-[#071112] shadow-lg shadow-[#2DD4BF]/25 transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {mode === "signin"
                ? isBusy
                  ? "Checking..."
                  : "Log in"
                : mode === "signup"
                  ? isBusy
                    ? "Creating account..."
                    : "Create account"
                  : isBusy
                    ? "Sending reset link..."
                    : "Send reset link"}
            </motion.button>
          </motion.form>
        </AnimatePresence>

        {mode === "signin" || mode === "signup" ? (
          <>
            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-[11px] font-medium text-[var(--muted)]">or continue with</span>
              <span className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <motion.button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isBusy}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/70 text-sm font-semibold text-[var(--fg)] transition-colors hover:border-lime/50 hover:bg-[var(--surface-2)] disabled:opacity-60 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                />
              </svg>
              <span>{googleBusy ? "Connecting to Google..." : "Continue with Google"}</span>
            </motion.button>
          </>
        ) : null}

        <div className="mt-5 text-center text-xs text-[var(--muted)]">
          {mode === "signin" ? (
            <>
              New to {brandConfig.name}?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="font-semibold text-lime hover:underline cursor-pointer"
              >
                Sign up
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="font-semibold text-lime hover:underline cursor-pointer"
            >
              Back to log in
            </button>
          )}
        </div>

        <p className="mt-4 text-center text-[10px] leading-relaxed text-[var(--muted)]">
          By continuing you acknowledge our draft{" "}
          <Link href="/terms" className="underline hover:text-[var(--fg)]">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-[var(--fg)]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </motion.div>
  );
}

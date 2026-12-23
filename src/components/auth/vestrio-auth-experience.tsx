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
type VisualState = "idle" | "loading" | "envelope" | "success" | "error";

interface VestrioAuthExperienceProps {
  nextPath?: string;
  initialError?: string | null;
  supabaseConfigured?: boolean;
}

const PETAL_INDICES = [0, 1, 2, 3, 4, 5] as const;

/**
 * 6-element morphing indicator inspired by tactile petal-pinwheel auth transitions:
 * - "loading": 6 rounded pills curl into a rotating Electric Lime pinwheel
 * - "error": unwinds into 6 crimson bars with a gentle shake
 * - "success": coalesces into a scalloped Electric Lime checkmark badge
 */
function MorphingAuthIndicator({ state }: { state: VisualState }) {
  if (state === "idle") return null;

  if (state === "success") {
    return (
      <motion.div
        initial={{ scale: 0.4, opacity: 0, rotate: -25 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto flex h-16 w-16 items-center justify-center"
        aria-label="Success"
      >
        <div className="relative flex h-14 w-14 items-center justify-center">
          {PETAL_INDICES.map((i) => (
            <motion.span
              key={i}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.03, duration: 0.28 }}
              className="absolute h-10 w-10 rounded-[12px] bg-gradient-to-br from-lime via-[#92E34D] to-[#2F7A4D]"
              style={{ transform: `rotate(${i * 30}deg)` }}
            />
          ))}
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.16, type: "spring", stiffness: 320, damping: 18 }}
            className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-obsidian text-lime"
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
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
        transition={{ duration: 0.45, ease: "easeInOut" }}
        className="mx-auto flex items-center justify-center gap-2 py-2"
        aria-label="Verification error"
      >
        {PETAL_INDICES.map((i) => (
          <motion.span
            key={i}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            className="h-2.5 w-6 rounded-full border border-danger bg-danger/25"
          />
        ))}
      </motion.div>
    );
  }

  // "loading" or "envelope"
  return (
    <div className="mx-auto flex h-14 w-14 items-center justify-center" aria-label="Working">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
        className="relative h-12 w-12"
      >
        {PETAL_INDICES.map((i) => {
          const angle = i * 60;
          return (
            <motion.span
              key={i}
              initial={{ scale: 0.5, opacity: 0.4 }}
              animate={{ scale: [0.85, 1.08, 0.85], opacity: [0.6, 1, 0.6] }}
              transition={{
                repeat: Infinity,
                duration: 1.2,
                delay: i * 0.1,
                ease: "easeInOut",
              }}
              className="absolute left-1/2 top-1/2 h-5 w-2.5 -ml-[5px] -mt-[10px] rounded-full bg-gradient-to-b from-lime to-[#387D55]"
              style={{
                transform: `rotate(${angle}deg) translateY(-13px)`,
              }}
            />
          );
        })}
      </motion.div>
    </div>
  );
}

/**
 * Animated organic wave header with Vestrio brand mark and morphing envelope state.
 */
function AnimatedWaveHeader({
  mode,
  visualState,
}: {
  mode: AuthMode;
  visualState: VisualState;
}) {
  const showEnvelope = mode === "forgot" || visualState === "envelope";

  return (
    <div className="relative h-48 overflow-hidden bg-[#0B1020] sm:h-52">
      {/* Deep ambient glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 65% 20%, rgba(183, 243, 107, 0.24), rgba(20, 42, 66, 0.2) 55%, rgba(11, 16, 32, 0.95) 100%)",
        }}
      />

      {/* Slowly undulating layered organic waves */}
      <motion.svg
        viewBox="0 0 600 220"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vestrioWaveA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#162847" />
            <stop offset="55%" stopColor="#214E4A" />
            <stop offset="100%" stopColor="#B7F36B" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="vestrioWaveB" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0E1A33" />
            <stop offset="50%" stopColor="#1B3C4E" />
            <stop offset="100%" stopColor="#65A85C" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="vestrioWaveC" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B7F36B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3B8C66" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        <motion.path
          d="M0,45 C110,95 210,15 350,62 C470,102 525,35 600,52 L600,220 L0,220 Z"
          fill="url(#vestrioWaveC)"
          animate={{
            d: [
              "M0,45 C110,95 210,15 350,62 C470,102 525,35 600,52 L600,220 L0,220 Z",
              "M0,62 C130,18 240,100 370,48 C485,12 545,82 600,44 L600,220 L0,220 Z",
              "M0,45 C110,95 210,15 350,62 C470,102 525,35 600,52 L600,220 L0,220 Z",
            ],
          }}
          transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
        />

        <motion.path
          d="M0,92 C140,42 250,128 395,78 C505,40 555,95 600,72 L600,220 L0,220 Z"
          fill="url(#vestrioWaveA)"
          animate={{
            d: [
              "M0,92 C140,42 250,128 395,78 C505,40 555,95 600,72 L600,220 L0,220 Z",
              "M0,74 C120,122 280,45 415,96 C510,126 560,65 600,88 L600,220 L0,220 Z",
              "M0,92 C140,42 250,128 395,78 C505,40 555,95 600,72 L600,220 L0,220 Z",
            ],
          }}
          transition={{ repeat: Infinity, duration: 7.5, ease: "easeInOut" }}
        />

        <motion.path
          d="M0,125 C160,158 290,92 435,128 C525,150 565,112 600,120 L600,220 L0,220 Z"
          fill="url(#vestrioWaveB)"
          animate={{
            d: [
              "M0,125 C160,158 290,92 435,128 C525,150 565,112 600,120 L600,220 L0,220 Z",
              "M0,140 C150,104 310,164 455,116 C540,94 575,134 600,128 L600,220 L0,220 Z",
              "M0,125 C160,158 290,92 435,128 C525,150 565,112 600,120 L600,220 L0,220 Z",
            ],
          }}
          transition={{ repeat: Infinity, duration: 11, ease: "easeInOut" }}
        />
      </motion.svg>

      {/* Top-left Vestrio brand mark */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 flex items-center justify-between px-6 pt-5"
      >
        <VestrioLogo size="md" className="[&_span]:!text-[#F5F7FA]" />
        <span className="rounded-full border border-lime/35 bg-[#0B1020]/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-lime backdrop-blur-sm">
          {brandConfig.launchMarket}
        </span>
      </motion.div>

      {/* Morphing Center Stage: Envelope seal when sending/resetting OR Hero headline */}
      <div className="relative z-10 flex flex-col justify-end px-6 pb-8 pt-4">
        <AnimatePresence mode="wait">
          {showEnvelope ? (
            <motion.div
              key="envelope-hero"
              initial={{ opacity: 0, scale: 0.72, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -12 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="flex flex-col items-center text-center"
            >
              <div className="relative flex h-16 w-24 items-center justify-center rounded-2xl border border-lime/40 bg-gradient-to-br from-[#1B3A4B] via-[#132340] to-[#0B1020] shadow-lg shadow-black/40">
                <svg
                  viewBox="0 0 96 64"
                  className="absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M4 8 L48 36 L92 8"
                    fill="none"
                    stroke="#B7F36B"
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                </svg>
                <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-lime text-xs font-black text-obsidian shadow-md">
                  V
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#F5F7FA]">
                {visualState === "success" ? "Check your email" : "Reset your password"}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FA] sm:text-3xl">
                {mode === "signup" ? "Join Vestrio" : "Welcome Back"}
              </h1>
              <p className="mt-1 text-xs text-[#C7D2E5] sm:text-sm">
                {mode === "signup"
                  ? "Build beyond ideas. Create your founder or builder account."
                  : "Pick up right where you left off with your startup team."}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Crisp organic curved transition into form sheet */}
      <svg
        viewBox="0 0 600 40"
        preserveAspectRatio="none"
        className="absolute bottom-[-1px] left-0 right-0 h-8 w-full"
        aria-hidden="true"
      >
        <path
          d="M0,26 C180,44 360,0 600,18 L600,40 L0,40 Z"
          fill="var(--surface)"
        />
      </svg>
    </div>
  );
}

export function VestrioAuthExperience({
  nextPath = "/dashboard",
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

  const isBusy = visualState === "loading" || googleBusy;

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
    setVisualState("loading");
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

    if (mode !== "forgot" && password.length < (mode === "signup" ? 10 : 6)) {
      setVisualState("error");
      setError(
        mode === "signup"
          ? "Choose a stronger password (at least 10 characters)."
          : "Please enter your password.",
      );
      return;
    }

    setVisualState(mode === "forgot" ? "envelope" : "loading");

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
        setNotice("Signed in! Opening your workspace...");

        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", data.user.id)
          .maybeSingle();

        setTimeout(() => {
          router.push(profile?.onboarding_completed ? nextPath : "/onboarding");
          router.refresh();
        }, 650);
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
          setTimeout(() => {
            router.push("/onboarding");
            router.refresh();
          }, 700);
          return;
        }

        setNotice(
          "If this email is eligible, a verification link has been sent. Check your inbox and spam folder.",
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

      setVisualState("success");
      setNotice(
        "If an account exists for that email, a password reset link has been sent.",
      );
    } catch {
      setVisualState("error");
      setError("Network error. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl shadow-black/35"
    >
      <AnimatedWaveHeader mode={mode} visualState={visualState} />

      <div className="px-6 pb-7 pt-3 sm:px-8">
        {!supabaseConfigured ? (
          <div className="mb-4 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-[var(--fg)]">
            <strong className="text-warning">Setup required:</strong> Configure Supabase environment
            variables in <code>.env.local</code>.
          </div>
        ) : null}

        {/* Morphing loader / error unwind / scalloped checkmark */}
        <AnimatePresence mode="wait">
          {visualState !== "idle" ? (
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

        {/* Cross-fading Form Body */}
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
              <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 focus-within:border-lime transition-colors">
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

            <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 focus-within:border-lime transition-colors">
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
              <div className="group relative flex items-center gap-3 border-b border-[var(--border)] pb-2.5 focus-within:border-lime transition-colors">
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
                  onClick={() => switchMode("forgot")}
                  className="text-xs font-semibold text-lime hover:underline cursor-pointer"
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
              className="mt-1 flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#B7F36B] via-[#A9EC5D] to-[#7BE063] font-display text-sm font-bold text-[#0B1020] shadow-lg shadow-lime/20 transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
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
                    ? "Sending link..."
                    : "Send reset link"}
            </motion.button>
          </motion.form>
        </AnimatePresence>

        {mode !== "forgot" ? (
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

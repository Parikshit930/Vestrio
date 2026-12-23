"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Compass } from "lucide-react";
import { brandConfig } from "@/lib/config/brand";

const INTRO_DURATION_MS = 2850;
const REDUCED_DURATION_MS = 900;

const WORDMARK_LETTERS = brandConfig.name.split("");

export function VestrioLogoSplash() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [exiting, setExiting] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const redirectedRef = React.useRef(false);

  const goToLogin = React.useCallback(() => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      router.replace("/login");
    }, prefersReduced ? 120 : 380);
  }, [prefersReduced, router]);

  React.useEffect(() => {
    if (paused) return;
    const duration = prefersReduced ? REDUCED_DURATION_MS : INTRO_DURATION_MS;
    const timer = window.setTimeout(() => {
      goToLogin();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [goToLogin, paused, prefersReduced]);

  const handleBrowseHome = () => {
    setPaused(true);
    redirectedRef.current = true;
  };

  return (
    <motion.main
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, scale: exiting && !prefersReduced ? 1.03 : 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden bg-[#071112] px-6 py-10 text-[#F2F7F7] select-none"
    >
      {/* Subtle architectural grid */}
      <div className="vestrio-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

      {/* Layered atmospheric Glacier Teal aurora glows */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 52% 46% at 50% 46%, rgba(45, 212, 191, 0.24), rgba(15, 76, 76, 0.14) 48%, rgba(7, 17, 18, 0) 78%)",
        }}
      />

      {/* Organic GPU-composited wave ribbons sweeping across the bottom */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="animate-wave-slow absolute bottom-0 left-0 h-full w-[140%] opacity-40"
        >
          <defs>
            <linearGradient id="splashWaveBack" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#0D9488" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#071112" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M0,120 C240,210 420,40 720,130 C1020,220 1220,70 1440,140 L1440,320 L0,320 Z"
            fill="url(#splashWaveBack)"
          />
        </svg>

        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="animate-wave-reverse absolute bottom-0 left-0 h-[82%] w-[140%] opacity-75"
        >
          <defs>
            <linearGradient id="splashWaveMid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D282A" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#0F4C4C" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.34" />
            </linearGradient>
          </defs>
          <path
            d="M0,165 C290,70 540,245 840,140 C1120,45 1290,190 1440,135 L1440,320 L0,320 Z"
            fill="url(#splashWaveMid)"
          />
        </svg>

        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="animate-wave-slow absolute bottom-0 left-0 h-[56%] w-[140%] opacity-90"
          style={{ animationDuration: "18s" }}
        >
          <defs>
            <linearGradient id="splashWaveFront" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#071112" stopOpacity="0.98" />
              <stop offset="55%" stopColor="#0C2224" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#103839" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          <path
            d="M0,190 C320,250 610,120 960,185 C1210,232 1340,150 1440,175 L1440,320 L0,320 Z"
            fill="url(#splashWaveFront)"
          />
        </svg>
      </div>

      {/* Top subtle badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.15 }}
        className="relative z-10 flex w-full max-w-5xl items-center justify-between"
      >
        <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6EE7B7]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
          {brandConfig.launchMarket} · Closed Beta
        </span>

        <button
          type="button"
          onClick={goToLogin}
          className="rounded-full border border-[#2DD4BF]/25 bg-[#0C1A1C]/70 px-3.5 py-1.5 text-xs font-medium text-[#C5D8D8] backdrop-blur-md transition-colors hover:border-[#2DD4BF]/60 hover:text-[#F2F7F7] cursor-pointer"
        >
          Skip intro
        </button>
      </motion.div>

      {/* CENTER HERO: Animated Vestrio Logo + Halo Rings + Wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Concentric radiating rings behind the logo */}
        <div className="relative flex h-36 w-36 items-center justify-center sm:h-44 sm:w-44">
          {!prefersReduced ? (
            <>
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.55, opacity: 0 }}
                animate={{ scale: [0.6, 1.38, 1.55], opacity: [0, 0.42, 0] }}
                transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
                className="pointer-events-none absolute inset-0 rounded-[36px] border border-[#2DD4BF]/50"
              />
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: [0.7, 1.22, 1.32], opacity: [0, 0.28, 0] }}
                transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1], delay: 0.52 }}
                className="pointer-events-none absolute inset-0 rounded-[36px] border border-[#6EE7B7]/45"
              />
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, rotate: -18 }}
                animate={{ opacity: 1, rotate: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute -inset-3 rounded-[40px] bg-gradient-to-tr from-[#2DD4BF]/20 via-transparent to-[#6EE7B7]/25 blur-xl"
              />
            </>
          ) : null}

          {/* Official Vestrio Mark — animated stroke + fill + apex dot bloom */}
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { scale: 0.58, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 210, damping: 18, mass: 0.9 }}
            className="relative flex h-28 w-28 items-center justify-center rounded-[30px] shadow-[0_24px_70px_-14px_rgba(45,212,191,0.45)] sm:h-32 sm:w-32"
          >
            <svg
              viewBox="0 0 64 64"
              fill="none"
              className="h-full w-full"
              role="img"
              aria-label={`${brandConfig.name} logo`}
            >
              <defs>
                <linearGradient id="splashMarkGrad" x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6EE7B7" />
                  <stop offset="55%" stopColor="#2DD4BF" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
                <linearGradient id="splashFrameGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#99F6E4" stopOpacity="0.68" />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              <rect width="64" height="64" rx="16" fill="#071112" />
              <motion.rect
                x="1.5"
                y="1.5"
                width="61"
                height="61"
                rx="14.5"
                stroke="url(#splashFrameGrad)"
                strokeWidth="1.6"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Outer V stroke trace first */}
              <motion.path
                d="M16 18L29.2 46H34.8L48 18H40.6L32 37.2L23.4 18H16Z"
                stroke="#6EE7B7"
                strokeWidth="1.1"
                strokeLinejoin="round"
                initial={prefersReduced ? { pathLength: 1, opacity: 0 } : { pathLength: 0, opacity: 0.9 }}
                animate={{ pathLength: 1, opacity: [0.9, 0.9, 0] }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Smooth gradient fill reveal */}
              <motion.path
                d="M16 18L29.2 46H34.8L48 18H40.6L32 37.2L23.4 18H16Z"
                fill="url(#splashMarkGrad)"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{ transformOrigin: "32px 32px" }}
                transition={{ duration: 0.52, delay: prefersReduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Iconic glowing apex orb */}
              <motion.circle
                cx="32"
                cy="18"
                r="3.5"
                fill="#F2F7F7"
                initial={prefersReduced ? { scale: 1 } : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                style={{ transformOrigin: "32px 18px" }}
                transition={{
                  type: "spring",
                  stiffness: 340,
                  damping: 16,
                  delay: prefersReduced ? 0 : 0.68,
                }}
              />
            </svg>
          </motion.div>
        </div>

        {/* Staggered kinetic wordmark */}
        <h1 className="mt-7 flex items-center justify-center font-display text-5xl font-bold tracking-tight sm:text-6xl">
          {WORDMARK_LETTERS.map((letter, idx) => (
            <motion.span
              key={`${letter}-${idx}`}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.44,
                delay: prefersReduced ? 0 : 0.52 + idx * 0.055,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="vestrio-gradient-text inline-block"
            >
              {letter}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: prefersReduced ? 0 : 1.0, ease: "easeOut" }}
          className="mt-3 text-sm font-medium tracking-wide text-[#9DBABA] sm:text-base"
        >
          {brandConfig.tagline}
        </motion.p>

        {/* Subtle kinetic hairline progress indicator leading directly into /login */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: prefersReduced ? 0 : 1.15, duration: 0.3 }}
          className="mt-8 w-52 sm:w-64"
        >
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#1E373A]">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: paused ? 1 : 1 }}
              transition={{
                duration: paused ? 0.2 : (prefersReduced ? REDUCED_DURATION_MS : INTRO_DURATION_MS - 950) / 1000,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#0D9488] via-[#2DD4BF] to-[#6EE7B7]"
            />
          </div>
          <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#6EE7B7]/80">
            Entering sign in...
          </p>
        </motion.div>
      </div>

      {/* Bottom manual actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: prefersReduced ? 0 : 1.15 }}
        className="relative z-10 flex flex-col items-center gap-3 sm:flex-row"
      >
        <button
          type="button"
          onClick={goToLogin}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] px-6 font-display text-sm font-bold text-[#071112] shadow-lg shadow-[#2DD4BF]/25 transition-transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
        >
          Continue to Sign In
          <ArrowRight className="h-4 w-4" />
        </button>

        <Link
          href="/home"
          onClick={handleBrowseHome}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#2DD4BF]/25 bg-[#0C1A1C]/70 px-5 text-sm font-medium text-[#D6E6E6] backdrop-blur-md transition-colors hover:border-[#2DD4BF]/55 hover:text-[#F2F7F7]"
        >
          <Compass className="h-4 w-4 text-[#2DD4BF]" />
          Explore Home
        </Link>
      </motion.div>
    </motion.main>
  );
}

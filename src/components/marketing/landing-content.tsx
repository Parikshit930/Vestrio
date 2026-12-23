"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  Cpu,
  Globe,
  Layers,
  Lock,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { brandConfig } from "@/lib/config/brand";
import { humanizeEnum } from "@/lib/utils/format";
import type { StartupRow } from "@/lib/supabase/types";

interface LandingContentProps {
  isAuthenticated: boolean;
  featuredStartups: StartupRow[];
}

type PresetKey = "balanced" | "skills" | "commitment";

const ENGINE_PRESETS: Record<
  PresetKey,
  {
    label: string;
    caption: string;
    weights: Array<{ label: string; pct: number }>;
  }
> = {
  balanced: {
    label: "Default (v1)",
    caption: "Live weights currently used by Vestrio's deterministic matching engine.",
    weights: [
      { label: "Skill overlap", pct: 40 },
      { label: "Weekly availability", pct: 18 },
      { label: "Industry alignment", pct: 14 },
      { label: "Work arrangement", pct: 10 },
      { label: "Compensation model", pct: 10 },
      { label: "Experience fit", pct: 8 },
    ],
  },
  skills: {
    label: "Skill-focused",
    caption: "Preview how technical overlap dominates when founders prioritize exact expertise.",
    weights: [
      { label: "Skill overlap", pct: 55 },
      { label: "Experience fit", pct: 15 },
      { label: "Weekly availability", pct: 12 },
      { label: "Industry alignment", pct: 8 },
      { label: "Work arrangement", pct: 5 },
      { label: "Compensation model", pct: 5 },
    ],
  },
  commitment: {
    label: "Availability-first",
    caption: "Preview how early co-founder searches emphasize time commitment & alignment.",
    weights: [
      { label: "Weekly availability", pct: 34 },
      { label: "Skill overlap", pct: 26 },
      { label: "Compensation model", pct: 16 },
      { label: "Work arrangement", pct: 10 },
      { label: "Industry alignment", pct: 8 },
      { label: "Experience fit", pct: 6 },
    ],
  },
};

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Sign in smoothly",
    description: "Google OAuth PKCE (minimal scopes) or Email & Password — one unified entry into your workspace.",
    icon: ShieldCheck,
  },
  {
    step: "02",
    title: "Publish or build profile",
    description: "Founders share concise summaries while locking confidential strategy behind PostgreSQL RLS.",
    icon: Layers,
  },
  {
    step: "03",
    title: "Match transparently",
    description: "Deterministic weighted scoring shows matching skills, gaps, and clear reasons — never a black box.",
    icon: Cpu,
  },
  {
    step: "04",
    title: "Form team & ship",
    description: "Accept applicants directly into private realtime chat, Kanban boards, milestones, and announcements.",
    icon: Rocket,
  },
] as const;

const FAQS = [
  {
    q: "Is Vestrio free right now?",
    a: "Yes. Vestrio is completely free during closed beta. Paid checkout, escrow, investments, and equity transfers are intentionally disabled while we focus on team formation and collaboration.",
  },
  {
    q: "Are there any fake startups or sample accounts on Vestrio?",
    a: "Never. Every profile, startup listing, application, message, and workspace is created by real customers. When a directory is empty, we display an honest empty state instead of fabricated entries.",
  },
  {
    q: "How do you protect confidential startup ideas?",
    a: "Public summaries live separately from confidential strategy (problem statements, proposed solutions, audience, vision) inside `startup_private_details`, enforced by PostgreSQL Row Level Security.",
  },
  {
    q: "How does matching work without paid AI APIs?",
    a: "Version 1 runs an explainable deterministic algorithm inside our own backend. No private ideas, user profiles, or messages are sent to external AI services.",
  },
  {
    q: "What Google permissions does sign-in request?",
    a: "Only the minimum OAuth scopes required for authentication: openid, email, and profile. We never request Gmail, Google Drive, or Contacts access.",
  },
  {
    q: "Will Vestrio support Android and iOS apps?",
    a: "Yes. Every workflow runs on a versioned REST API (/api/v1) with a documented OpenAPI 3.1 spec so future native Kotlin and Swift apps share the exact same backend and security policies.",
  },
] as const;

export function LandingContent({ isAuthenticated, featuredStartups }: LandingContentProps) {
  const [preset, setPreset] = React.useState<PresetKey>("balanced");
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const activePreset = ENGINE_PRESETS[preset];

  return (
    <main className="flex-1 overflow-x-clip">
      {/* FLAGSHIP LIQUID-GLASS HERO */}
      <section className="relative vestrio-grid vestrio-glow border-b border-[var(--border)] overflow-hidden">
        {/* Subtle GPU-drifting atmospheric ribbon */}
        <svg
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="animate-wave-slow pointer-events-none absolute -top-10 left-0 h-72 w-[135%] opacity-35"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="heroRibbon" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0" />
              <stop offset="45%" stopColor="#2DD4BF" stopOpacity="0.32" />
              <stop offset="75%" stopColor="#6EE7B7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,120 C240,20 520,210 820,95 C1100,-10 1280,150 1440,70 L1440,260 L0,260 Z"
            fill="url(#heroRibbon)"
          />
        </svg>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-12 lg:px-8 lg:pb-28">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-lime">
                <Sparkles className="h-3.5 w-3.5" />
                Startup team formation · India first
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.44, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 font-display text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.04]"
            >
              Build Beyond Ideas.
              <span className="vestrio-gradient-text block">Assemble teams that ship.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg"
            >
              {brandConfig.name} pairs founders with engineers, designers, marketers, and operators
              through transparent matching, privacy-locked startup briefs, and private realtime
              execution workspaces.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <Button
                asChild
                size="lg"
                className="bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] text-[#071112] font-bold shadow-lg shadow-[#2DD4BF]/20 hover:brightness-105"
              >
                <Link href={isAuthenticated ? "/dashboard" : "/login"}>
                  Find Your Team
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="backdrop-blur-md">
                <Link href="/startups">
                  <Compass className="h-4 w-4" />
                  Explore Startups
                </Link>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.48, delay: 0.24 }}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[var(--muted)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Zero fake listings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                43 RLS-protected tables
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Mumbai edge placement
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Free closed beta
              </span>
            </motion.div>
          </div>

          {/* Right Floating Glass Interactive Matching Engine Preview (Zero Fake Data!) */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.52, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="animate-float-gentle glass-card relative overflow-hidden rounded-3xl p-6 sm:p-7">
              <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#2DD4BF]/18 blur-2xl" />

              <div className="relative flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime">
                    Deterministic Engine · v1
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold">
                    Interactive Weight Explorer
                  </h2>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                  <Cpu className="h-4 w-4" />
                </span>
              </div>

              <div className="relative mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-1">
                {(Object.keys(ENGINE_PRESETS) as PresetKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                      preset === key
                        ? "bg-lime text-[#071112]"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {ENGINE_PRESETS[key].label}
                  </button>
                ))}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                {activePreset.caption}
              </p>

              <div className="mt-5 space-y-3">
                {activePreset.weights.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--fg)]">{row.label}</span>
                      <span className="font-mono font-semibold text-lime">{row.pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                      <div
                        className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#0D9488] via-[#2DD4BF] to-[#6EE7B7] transition-transform duration-300 ease-out"
                        style={{ transform: `scaleX(${row.pct / 60})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-5 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)]">
                Transparent rule-based preview — zero protected traits, zero private data sent to
                external AI APIs.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* BENTO CAPABILITY ARCHITECTURE */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Platform architecture
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Engineered like a serious company, not a demo
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            Every workflow runs on real PostgreSQL tables, explicit server-side authorization, and
            edge-placed glass interfaces tuned for speed.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-6">
          <Card className="glass-card-interactive md:col-span-4">
            <CardContent className="p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">
                Confidential Ideas Stay Locked by Default
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
                Public startup discovery cards live in a separate table from your problem statement,
                proposed solution, target audience, and vision. PostgreSQL Row Level Security keeps
                confidential details hidden unless you explicitly opt to publish them.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card-interactive md:col-span-2">
            <CardContent className="p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">Edge-Placed Speed</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Deployed on Cloudflare Workers placed in Mumbai next to `ap-south-1` Supabase, with
                zero unnecessary auth round-trips on public routes.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card-interactive md:col-span-2">
            <CardContent className="p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                <MessageSquare className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">Realtime Team Hubs</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Member-isolated 1:1 &amp; group messaging, 5-column Kanban boards, milestones,
                announcements, and activity logs.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card-interactive md:col-span-2">
            <CardContent className="p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">Privacy &amp; Compliance</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Minimal OAuth scopes, unbundled consent records, JSON data export, blocking,
                grievance tracking, and append-only audit logs.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card-interactive md:col-span-2">
            <CardContent className="p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                <Globe className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">Mobile &amp; PWA Ready</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Installable web shell plus a documented versioned `/api/v1` OpenAPI 3.1 contract
                built for future Kotlin &amp; Swift apps.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/30">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Workflow
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              From solo idea to execution workspace
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.32, delay: idx * 0.05 }}
                >
                  <Card className="glass-card-interactive h-full">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-lime/25 bg-lime/10 text-lime">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--muted)]">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-5 font-display text-lg font-semibold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                        {item.description}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOUNDERS VS BUILDERS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Card className="glass-card-interactive">
          <CardContent className="p-8">
            <Badge variant="lime">For Founders</Badge>
            <h3 className="mt-4 font-display text-2xl font-bold">
              Turn your vision into an aligned founding team
            </h3>
            <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
              <li className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Protect confidential strategy and problem statements until you decide to share them.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Define required skills, weekly hours, work mode, and compensation upfront.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Move accepted builders straight into a dedicated Kanban &amp; milestone workspace.</span>
              </li>
            </ul>
            <Button asChild variant="outline" className="mt-8">
              <Link href={isAuthenticated ? "/startups/new" : "/login"}>
                Publish a Startup
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card-interactive">
          <CardContent className="p-8">
            <Badge variant="default">For Builders</Badge>
            <h3 className="mt-4 font-display text-2xl font-bold">
              Join early startups worth your time
            </h3>
            <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
              <li className="flex items-start gap-2.5">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Filter real listings by skills, stage, industry, hours, and compensation model.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Inspect transparent match breakdowns showing overlapping skills and gaps.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Message founders directly inside RLS-isolated realtime conversations.</span>
              </li>
            </ul>
            <Button asChild variant="outline" className="mt-8">
              <Link href="/builders">
                Explore Builder Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* LIVE FEATURED PUBLIC STARTUPS (ZERO DUMMY DATA) */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]/25">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
                Live opportunities
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
                Public startups recruiting now
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Every listing below is published directly by a real founder with public visibility enabled.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/startups">
                View all startups
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="mt-10">
            {featuredStartups.length === 0 ? (
              <EmptyState
                icon={<Rocket className="h-6 w-6" />}
                title="No public startups published yet"
                description="Vestrio never populates fake listings or dummy profiles. Sign in to be the first founder to launch a real startup opportunity and build your team here."
                action={
                  <>
                    <Button
                      asChild
                      className="bg-gradient-to-r from-[#6EE7B7] to-[#2DD4BF] text-[#071112] font-bold hover:brightness-105"
                    >
                      <Link href={isAuthenticated ? "/startups/new" : "/login"}>
                        Be the first founder
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/how-it-works">See how it works</Link>
                    </Button>
                  </>
                }
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredStartups.map((startup) => (
                  <Link key={startup.id} href={`/startups/${startup.id}`} className="group">
                    <Card className="glass-card-interactive h-full">
                      <CardContent className="flex h-full flex-col p-6">
                        <div className="flex items-start justify-between gap-3">
                          <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
                          <Badge variant="muted">{startup.industry}</Badge>
                        </div>
                        <h3 className="mt-4 font-display text-xl font-semibold transition-colors group-hover:text-lime">
                          {startup.name}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">
                          {startup.one_line_idea}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {(startup.required_skills ?? []).slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-xs text-[var(--fg)]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                        <div className="mt-auto flex items-center justify-between border-t border-[var(--border)]/60 pt-5 text-xs text-[var(--muted)]">
                          <span>{humanizeEnum(startup.work_arrangement)}</span>
                          <span>{humanizeEnum(startup.compensation_model)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            FAQ
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
            Common questions
          </h2>
        </div>

        <div className="glass-card mt-10 divide-y divide-[var(--border)] overflow-hidden rounded-2xl">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-base font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]/40 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-lime transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen ? (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-[var(--muted)]">
                    {item.a}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-lime/30 bg-gradient-to-br from-[#0F2A2C] via-[#0A1B1D] to-[#071112] p-10 text-center sm:p-16">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[620px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
            style={{ background: "radial-gradient(circle, #2DD4BF, transparent 70%)" }}
          />
          <h2 className="relative font-display text-3xl font-bold text-[#F2F7F7] sm:text-5xl">
            Ready to build with the right team?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm text-[#9DBABA] sm:text-base">
            Sign in with Google or email in seconds. Publish your startup or discover real projects
            aligned with your skills.
          </p>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] text-[#071112] font-bold shadow-lg shadow-[#2DD4BF]/25 hover:brightness-105"
            >
              <Link href={isAuthenticated ? "/dashboard" : "/login"}>
                Find Your Team
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-[#2DD4BF]/35 text-[#F2F7F7] hover:bg-[#112A2D]"
            >
              <Link href="/startups">Explore Startups</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

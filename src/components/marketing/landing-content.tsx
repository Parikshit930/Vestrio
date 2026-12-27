"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Compass,
  Rocket,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brandConfig } from "@/lib/config/brand";
import { humanizeEnum } from "@/lib/utils/format";
import type { StartupRow } from "@/lib/supabase/types";

interface LandingContentProps {
  isAuthenticated: boolean;
  featuredStartups: StartupRow[];
}

const FLOW_STEPS = [
  {
    step: "01",
    title: "Share or discover",
    description:
      "Publish a startup brief with private details locked, or build a profile with your skills and weekly hours.",
  },
  {
    step: "02",
    title: "Match transparently",
    description:
      "See exact skill overlap, availability fit, and clear reasons behind every recommendation — never a black box.",
  },
  {
    step: "03",
    title: "Build together",
    description:
      "Move accepted teammates into encrypted team chat, Kanban boards, pitches, and scheduled meetings.",
  },
] as const;

export function LandingContent({ isAuthenticated, featuredStartups }: LandingContentProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/login";

  return (
    <main className="flex-1 overflow-x-clip">
      {/* 1. CLEAN CENTERED HERO */}
      <section className="relative vestrio-grid vestrio-glow overflow-hidden">
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-20 text-center sm:px-6 sm:pb-28 sm:pt-28 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href="/explore"
              className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-lime transition-colors hover:border-lime/50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Free closed beta · {brandConfig.launchMarket}
            </Link>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 font-display text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl lg:text-[4.5rem] lg:leading-[1.03]"
          >
            {brandConfig.tagline}
            <span className="vestrio-gradient-text mt-1 block">
              Build with the right team.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg"
          >
            Connect with founders, engineers, and designers. Match clearly, protect your ideas, and
            execute together in one calm workspace.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-3.5"
          >
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] px-7 font-bold text-[#071112] shadow-lg shadow-[#2DD4BF]/20 transition-all hover:brightness-105"
            >
              <Link href={primaryHref}>
                {isAuthenticated ? "Open Dashboard" : "Find Your Team"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto px-7">
              <Link href="/startups">
                <Compass className="h-4 w-4" />
                Explore Startups
              </Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.24 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--muted)]"
          >
            <span>Real people only</span>
            <span className="opacity-40" aria-hidden="true">·</span>
            <span>Private ideas by default</span>
            <span className="opacity-40" aria-hidden="true">·</span>
            <span>Encrypted team chat</span>
          </motion.div>
        </div>
      </section>

      {/* 2. HOW IT FLOWS — 3-step airy strip */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/25">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid gap-10 md:grid-cols-3 md:gap-12">
            {FLOW_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
              >
                <span className="font-mono text-xs font-semibold text-lime">{item.step}</span>
                <h2 className="mt-2 font-display text-lg font-semibold text-[var(--fg)]">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. LIVE STARTUPS (ZERO DUMMY DATA) */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Live
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Startups recruiting now
            </h2>
          </div>
          <Link
            href="/startups"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-lime"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8">
          {featuredStartups.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] p-8 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime/10 text-lime">
                  <Rocket className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold text-[var(--fg)]">
                    Be the first founder to launch here
                  </h3>
                  <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
                    We never seed fake listings. Real public startups appear here as soon as
                    founders publish them.
                  </p>
                </div>
              </div>
              <Button
                asChild
                size="sm"
                className="shrink-0 bg-gradient-to-r from-[#6EE7B7] to-[#2DD4BF] font-bold text-[#071112] hover:brightness-105"
              >
                <Link href={isAuthenticated ? "/startups/new" : "/login"}>
                  Publish a startup
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featuredStartups.map((startup) => (
                <Link
                  key={startup.id}
                  href={`/startups/${startup.id}`}
                  className="group flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] p-6 transition-colors hover:border-lime/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
                    <span className="text-xs text-[var(--muted)]">{startup.industry}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-[var(--fg)] transition-colors group-hover:text-lime">
                    {startup.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[var(--muted)]">
                    {startup.one_line_idea}
                  </p>
                  {(startup.required_skills ?? []).length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(startup.required_skills ?? []).slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg)]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-auto flex items-center justify-between pt-5 text-xs text-[var(--muted)]">
                    <span>{humanizeEnum(startup.work_arrangement)}</span>
                    <span className="inline-flex items-center gap-1 text-[var(--fg)] transition-colors group-hover:text-lime">
                      View
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. FOUNDERS / BUILDERS — Clean split, no heavy boxes */}
      <section className="border-t border-[var(--border)]">
        <div className="mx-auto grid max-w-6xl divide-y divide-[var(--border)] px-4 sm:px-6 md:grid-cols-2 md:divide-x md:divide-y-0 lg:px-8">
          <div className="py-16 md:pr-12 lg:py-20 lg:pr-16">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Founders
            </p>
            <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight">
              Turn an idea into a shipping team
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Keep confidential details private until you choose to share them.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>List exact roles, weekly commitment, and collaboration terms.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Auto-create private chat and Kanban workspaces when members join.</span>
              </li>
            </ul>
            <Link
              href={isAuthenticated ? "/startups/new" : "/login"}
              className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:underline"
            >
              Publish a startup
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="py-16 md:pl-12 lg:py-20 lg:pl-16">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Builders
            </p>
            <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight">
              Find early projects worth building
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Filter real opportunities by skill, stage, hours, and work mode.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Review transparent match scores showing skill overlap and gaps.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                <span>Join pitches, schedule meetings, and chat directly with founders.</span>
              </li>
            </ul>
            <Link
              href="/builders"
              className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:underline"
            >
              Browse builders
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. QUIET FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-lime/25 bg-gradient-to-br from-[#0F2A2C] via-[#0A1B1D] to-[#071112] px-6 py-14 text-center sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-52 w-[560px] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, #2DD4BF, transparent 70%)" }}
          />
          <h2 className="relative font-display text-3xl font-bold tracking-tight text-[#F2F7F7] sm:text-4xl">
            Ready to build?
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-sm text-[#A7C2C2] sm:text-base">
            Sign in with Google or email in seconds. Free during closed beta.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-[#6EE7B7] via-[#2DD4BF] to-[#14B8A6] px-7 font-bold text-[#071112] shadow-lg shadow-[#2DD4BF]/25 hover:brightness-105"
            >
              <Link href={primaryHref}>
                {isAuthenticated ? "Open Dashboard" : "Find Your Team"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="text-[#D4E6E6] hover:bg-[#112A2D] hover:text-white"
            >
              <Link href="/how-it-works">How it works</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

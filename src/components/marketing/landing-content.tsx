"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Compass,
  Cpu,
  Layers,
  Lock,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  CheckCircle2,
  ChevronDown,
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

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Sign in with Google",
    description: "One unified Continue with Google button using minimal openid, email, and profile scopes.",
    icon: ShieldCheck,
  },
  {
    step: "02",
    title: "Publish an idea or build a profile",
    description: "Founders share summaries while keeping confidential details private. Builders showcase real skills and availability.",
    icon: Layers,
  },
  {
    step: "03",
    title: "Match transparently",
    description: "Our deterministic matching engine scores skills, hours, industry alignment, work mode, and compensation expectations.",
    icon: Cpu,
  },
  {
    step: "04",
    title: "Form a team & execute",
    description: "Accept applications, connect privately via realtime messaging, and collaborate in a dedicated team workspace.",
    icon: Rocket,
  },
] as const;

const MATCHING_FACTORS = [
  { label: "Skill overlap", weight: "40%", detail: "Direct overlap between required startup skills and builder expertise." },
  { label: "Weekly availability", weight: "18%", detail: "Realistic time commitment fit between founder expectations and builder capacity." },
  { label: "Industry alignment", weight: "14%", detail: "Shared focus areas and domain interests across sectors." },
  { label: "Work arrangement", weight: "10%", detail: "Remote, hybrid, onsite, or flexible preference compatibility." },
  { label: "Compensation model", weight: "10%", detail: "Alignment across equity discussion, paid, stipend, or volunteer expectations." },
  { label: "Experience level", weight: "8%", detail: "Stage-appropriate seniority fit — never using sensitive personal attributes." },
] as const;

const FAQS = [
  {
    q: "Is Vestrio free right now?",
    a: "Yes. Vestrio is completely free during our closed beta. Paid checkout, escrow, investments, and equity transfers are intentionally disabled while we focus on team formation and collaboration.",
  },
  {
    q: "Are there any fake startups or sample accounts on Vestrio?",
    a: "Never. Every profile, startup listing, application, message, and workspace on Vestrio is created by real members. When a directory is empty, we show an honest empty state instead of fabricated entries.",
  },
  {
    q: "How do you protect confidential startup ideas?",
    a: "Startup summaries live in a separate database table from confidential details (problem statements, proposed solutions, vision). Private details are restricted by PostgreSQL Row Level Security and stay hidden unless the founder explicitly chooses to make them public.",
  },
  {
    q: "How does matching work without paid AI APIs?",
    a: "Version 1 uses a fully explainable deterministic matching engine inside our own backend. You see the exact score breakdown, matching skills, missing skills, and reasons. No private ideas or messages are sent to external AI services.",
  },
  {
    q: "What Google permissions does sign-in request?",
    a: "Only the minimum OAuth scopes required for authentication: openid, email, and profile. We never ask for access to Gmail, Google Drive, or Contacts.",
  },
  {
    q: "Will Vestrio support Android and iOS apps?",
    a: "Yes. Every core workflow runs on a versioned REST API (/api/v1) backed by Supabase PostgreSQL so future native Kotlin and Swift apps share the exact same accounts, security rules, and data.",
  },
] as const;

export function LandingContent({ isAuthenticated, featuredStartups }: LandingContentProps) {
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <main className="flex-1 overflow-x-clip">
      {/* HERO */}
      <section className="relative vestrio-grid vestrio-glow border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Badge variant="lime" className="mb-6 px-3.5 py-1 text-xs font-semibold">
                <Sparkles className="h-3 w-3" />
                Launching for India&apos;s builders &amp; founders
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="font-display text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl lg:text-7xl lg:leading-[1.06]"
            >
              Build Beyond Ideas.
              <span className="block text-lime">Form teams that ship.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg"
            >
              {brandConfig.name} connects founders who have validated problems with developers,
              designers, marketers, and operators ready to build real startups together — from
              explainable matching to private workspaces.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18 }}
              className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
            >
              <Button asChild variant="lime" size="lg" className="w-full sm:w-auto">
                <Link href={isAuthenticated ? "/dashboard" : "/login"}>
                  Find Your Team
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link href="/startups">
                  <Compass className="h-4 w-4" />
                  Explore Startups
                </Link>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-[var(--muted)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Zero fake listings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Explainable matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Private team workspaces
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                Row Level Security by default
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            How it works
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From solo idea to active execution workspace
          </h2>
          <p className="mt-3 text-[var(--muted)]">
            Not a job board. Not a noisy feed. Every workflow is built around assembling committed
            early-stage teams.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <Card className="h-full border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-lime/40">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime/10 text-lime">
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
      </section>

      {/* FOUNDERS VS BUILDERS */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/40">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Card className="border-[var(--border)] bg-[var(--surface)]">
            <CardContent className="p-8">
              <Badge variant="lime">For Founders</Badge>
              <h3 className="mt-4 font-display text-2xl font-bold">
                Turn your vision into an aligned founding team
              </h3>
              <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>Keep confidential problem statements and strategy private until you decide to share them.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Target className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>Publish structured open roles with required skills, hours, and compensation expectations.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>Accept applicants straight into a private team workspace with tasks, milestones, and announcements.</span>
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

          <Card className="border-[var(--border)] bg-[var(--surface)]">
            <CardContent className="p-8">
              <Badge variant="default">For Builders</Badge>
              <h3 className="mt-4 font-display text-2xl font-bold">
                Work on meaningful startups worth your time
              </h3>
              <ul className="mt-6 space-y-3 text-sm text-[var(--muted)]">
                <li className="flex items-start gap-2.5">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>Filter opportunities by skills, stage, industry, hours, work arrangement, and compensation model.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>See transparent match scores showing matching skills, missing skills, and reasons.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  <span>Communicate directly with founders in private realtime threads and collaborate on clear milestones.</span>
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
        </div>
      </section>

      {/* LIVE FEATURED PUBLIC STARTUPS (ZERO DUMMY DATA) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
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
              description="Vestrio never populates fake listings or dummy profiles. Sign in with Google to be the first founder to publish a startup opportunity and build your team here."
              action={
                <>
                  <Button asChild variant="lime">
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
                  <Card className="h-full transition-all hover:border-lime/50 hover:-translate-y-0.5">
                    <CardContent className="flex h-full flex-col p-6">
                      <div className="flex items-start justify-between gap-3">
                        <Badge variant="lime">{humanizeEnum(startup.stage)}</Badge>
                        <Badge variant="muted">{startup.industry}</Badge>
                      </div>
                      <h3 className="mt-4 font-display text-xl font-semibold group-hover:text-lime transition-colors">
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
                      <div className="mt-auto pt-5 flex items-center justify-between text-xs text-[var(--muted)] border-t border-[var(--border)]/60">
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
      </section>

      {/* EXPLAINABLE MATCHING */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              Explainable matching
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
              Transparent compatibility — never a black box
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Every recommendation shows exactly why a startup and builder align using weighted,
              non-sensitive factors. Scores guide discovery and never guarantee outcomes.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MATCHING_FACTORS.map((factor) => (
              <Card key={factor.label} className="bg-[var(--surface)]">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold">{factor.label}</h3>
                    <span className="font-mono text-sm font-bold text-lime">{factor.weight}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                    {factor.detail}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST & COMMUNITY STANDARDS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-12 lg:grid-cols-3">
          <div>
            <ShieldCheck className="h-7 w-7 text-lime" />
            <h3 className="mt-4 font-display text-lg font-semibold">Security by architecture</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              PostgreSQL Row Level Security, server-verified authorization, strict CSP headers,
              private storage signed URLs, and mandatory MFA controls for administrators.
            </p>
          </div>
          <div>
            <Lock className="h-7 w-7 text-lime" />
            <h3 className="mt-4 font-display text-lg font-semibold">Privacy-first data controls</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Minimal Google OAuth scopes, granular visibility controls, unbundled consent logs,
              self-service data export, and auditable account deletion workflows.
            </p>
          </div>
          <div>
            <Users className="h-7 w-7 text-lime" />
            <h3 className="mt-4 font-display text-lg font-semibold">Accountable community</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Blocking, content reporting, grievance deadline tracking, moderation appeals, and
              append-only audit logging keep teams focused and safe.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]/30">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
              FAQ
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
              Common questions
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-base font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]/50 cursor-pointer"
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
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-lime/30 bg-gradient-to-br from-obsidian-elevated via-obsidian-soft to-obsidian p-10 text-center sm:p-16">
          <h2 className="font-display text-3xl font-bold text-cloud sm:text-5xl">
            Ready to build with the right team?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-[#9AA7C2] sm:text-base">
            Join with Google in seconds. Create your founder or builder profile and start turning
            ideas into shipped products.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button asChild variant="lime" size="lg">
              <Link href={isAuthenticated ? "/dashboard" : "/login"}>
                Find Your Team
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-[#243050] text-cloud hover:bg-[#17203A]"
            >
              <Link href="/startups">Explore Startups</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

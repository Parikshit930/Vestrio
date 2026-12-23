import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "How It Works",
  description: "Step-by-step guide to forming a startup team on Vestrio.",
};

const STEPS = [
  {
    num: "01",
    title: "Unified Google Sign-In",
    points: [
      "Single 'Continue with Google' flow for both new and returning users.",
      "Minimal OAuth scopes: openid, email, and profile only.",
      "Existing accounts jump straight to the dashboard; new users go to guided onboarding.",
    ],
  },
  {
    num: "02",
    title: "Founder & Builder Onboarding",
    points: [
      "Choose whether you have an idea, want to join a startup, or both.",
      "Add skills, availability, industry interests, work mode, and compensation preference.",
      "18+ eligibility confirmation and unbundled privacy/marketing consent records.",
    ],
  },
  {
    num: "03",
    title: "Structured Discovery & Explainable Matching",
    points: [
      "Founders create public summaries while keeping confidential details locked by default.",
      "Builders search with multi-attribute filters and bookmark startups.",
      "Deterministic match scores show overlapping skills, missing skills, and reasons.",
    ],
  },
  {
    num: "04",
    title: "Applications, Connections & Realtime Messaging",
    points: [
      "Builders apply with a pitch and portfolio link; founders shortlist, accept, or reject.",
      "Mutual connections prevent spam and honor user blocks automatically.",
      "Private 1:1 and team chat threads powered by Supabase Realtime.",
    ],
  },
  {
    num: "05",
    title: "Dedicated Startup Workspaces",
    points: [
      "Accepted members automatically join the startup's private workspace.",
      "Kanban task board (Backlog, To Do, In Progress, In Review, Completed).",
      "Milestones, announcements, shared links, activity feed, and immutable term revisions.",
    ],
  },
];

export default async function HowItWorksPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
          Workflow
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          How Vestrio works
        </h1>
        <p className="mt-4 max-w-2xl text-[var(--muted)]">
          Five structured stages engineered to help genuine founders and builders go from zero to
          working startup team.
        </p>

        <div className="mt-12 space-y-5">
          {STEPS.map((step) => (
            <Card key={step.num}>
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
                  <span className="font-mono text-2xl font-bold text-lime">{step.num}</span>
                  <div className="flex-1">
                    <h2 className="font-display text-xl font-semibold">{step.title}</h2>
                    <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                      {step.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12">
          <Button asChild variant="lime" size="lg">
            <Link href={session ? "/dashboard" : "/login"}>
              Find Your Team
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

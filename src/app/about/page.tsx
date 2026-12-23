import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Layers, Cpu } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { brandConfig } from "@/lib/config/brand";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description: `Learn why ${brandConfig.name} exists and how we approach startup team formation.`,
};

export default async function AboutPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">About</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Built for people who want to build real companies together.
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-relaxed text-[var(--muted)]">
          {brandConfig.name} starts with a simple belief: great ideas rarely stall for lack of
          ambition — they stall because founders cannot find trustworthy collaborators, and talented
          builders cannot easily evaluate real early-stage projects. Starting in India&apos;s
          student, independent developer, and founder ecosystem, we replace noisy feeds and
          unstructured cold messages with transparent matching, privacy-safe idea discovery, and
          execution workspaces.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="p-6">
              <Layers className="h-6 w-6 text-lime" />
              <h2 className="mt-4 font-display text-lg font-semibold">Team formation first</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Every workflow leads toward real collaboration — structured roles, mutual
                connections, shared milestones, and clear ownership.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Cpu className="h-6 w-6 text-lime" />
              <h2 className="mt-4 font-display text-lg font-semibold">Zero fake momentum</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                We never seed fake users, inflated counters, or fabricated startup stories. Every
                opportunity comes directly from a real member.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <ShieldCheck className="h-6 w-6 text-lime" />
              <h2 className="mt-4 font-display text-lg font-semibold">Privacy &amp; security core</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Confidential startup details, direct messages, and workspaces are protected at the
                database layer with PostgreSQL Row Level Security.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Button asChild variant="lime">
            <Link href={session ? "/dashboard" : "/login"}>
              Get started with Google
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/how-it-works">How it works</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

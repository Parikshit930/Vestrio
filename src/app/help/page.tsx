import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Help Centre",
  description: "Guides and answers for using Vestrio safely and effectively.",
};

const TOPICS = [
  {
    title: "Getting started with Google Sign-In",
    body: "Click 'Continue with Google' on the sign-in page. We only request openid, email, and profile scopes. New accounts are guided straight into onboarding.",
  },
  {
    title: "Protecting confidential startup details",
    body: "When creating a startup, problem statements, solutions, targets, and vision are stored separately in startup_private_details. They remain hidden from the public unless you explicitly enable public details.",
  },
  {
    title: "Understanding explainable match scores",
    body: "Version 1 scores compatibility using skills (40%), availability (18%), industry interest (14%), work arrangement (10%), compensation model (10%), and experience fit (8%). No sensitive personal traits are used.",
  },
  {
    title: "Collaborating inside team workspaces",
    body: "When a founder accepts an application, a dedicated team workspace is automatically prepared with Kanban task tracking, milestones, announcements, and activity history.",
  },
  {
    title: "Blocking, reporting & privacy requests",
    body: "You can block users, report content or unlawful activity, export your personal data as JSON, or request account deletion from Settings at any time.",
  },
  {
    title: "Admin MFA & security controls",
    body: "Privileged moderator and admin APIs require multi-factor authentication (AAL2) and record every action in an append-only audit log.",
  },
];

export default async function HelpPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-lime font-mono text-xs font-semibold uppercase tracking-widest">
          <BookOpen className="h-4 w-4" />
          Help Centre
        </div>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">How can we help?</h1>
        <p className="mt-3 text-[var(--muted)]">
          Practical answers covering authentication, privacy, matching, workspaces, and safety.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {TOPICS.map((topic) => (
            <Card key={topic.title}>
              <CardContent className="p-6">
                <h2 className="font-display text-lg font-semibold">{topic.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{topic.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="lime">
            <Link href="/contact">
              Contact &amp; Grievance
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/guidelines">Community Guidelines</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

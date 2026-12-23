import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Vestrio pricing architecture. Free during closed beta with paid checkout disabled.",
};

const PLANS = [
  {
    name: "Early Builder & Founder",
    price: "₹0",
    period: "during closed beta",
    badge: "Active now",
    highlight: true,
    features: [
      "Continue with Google & full profile",
      "Publish startup listings with private details",
      "Search & filter startups and builders",
      "Explainable deterministic matching",
      "Applications, connections & private messaging",
      "Team workspace, Kanban tasks & milestones",
      "Privacy controls, export & deletion requests",
    ],
  },
  {
    name: "Founder Pro",
    price: "TBD",
    period: "planned future tier",
    badge: "Not yet available",
    highlight: false,
    features: [
      "Everything in Early Beta",
      "Expanded team matching analytics",
      "Higher workspace attachment storage",
      "Optional enhanced matching adapters",
    ],
  },
  {
    name: "Team Workspace Pro",
    price: "TBD",
    period: "planned future tier",
    badge: "Not yet available",
    highlight: false,
    features: [
      "Everything in Founder Pro",
      "Extended activity history & exports",
      "Custom team role templates",
      "University & incubator cohort support",
    ],
  },
];

export default async function PricingPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Pricing architecture
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Free during closed beta
          </h1>
          <p className="mt-4 text-[var(--muted)]">
            Paid checkout, escrow, investments, and equity transfers are intentionally disabled in
            the initial release. Future plans will only launch after tax, payment, and consumer-law
            review.
          </p>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-lime/30 bg-lime/10 p-4 text-sm text-[var(--fg)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
          <span>No credit card or payment details are collected anywhere on Vestrio right now.</span>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <Card
              key={plan.name}
              className={plan.highlight ? "border-lime/50 bg-[var(--surface)]" : "bg-[var(--surface)]/70"}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant={plan.highlight ? "lime" : "muted"}>{plan.badge}</Badge>
                </div>
                <CardTitle className="mt-3 text-xl">{plan.name}</CardTitle>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold">{plan.price}</span>
                  <span className="text-xs text-[var(--muted)]">{plan.period}</span>
                </div>
                <CardDescription>
                  {plan.highlight
                    ? "All core team formation and collaboration workflows."
                    : "Architectural placeholder — checkout disabled."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm text-[var(--muted)]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                {plan.highlight ? (
                  <Button asChild variant="lime" className="mt-8 w-full">
                    <Link href={session ? "/dashboard" : "/login"}>Join Free Beta</Link>
                  </Button>
                ) : (
                  <Button variant="outline" className="mt-8 w-full" disabled>
                    Checkout disabled
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { brandConfig } from "@/lib/config/brand";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service (Draft)",
  description: `Draft terms of service for ${brandConfig.name}.`,
};

export default async function TermsPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <Badge variant="warning">Draft 0.1.0 — Counsel review pending</Badge>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">Terms of Service</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Draft terms for closed-beta planning. These terms are not a substitute for formal Indian
          legal review and must be finalized before commercial or public launch.
        </p>

        <div className="mt-10 space-y-6 text-sm leading-relaxed text-[var(--muted)]">
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">1. Eligibility</h2>
            <p className="mt-2">
              The initial platform is limited to individuals who are 18 years of age or older and
              capable of entering binding agreements under applicable law.
            </p>
          </section>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              2. No financial, legal, or escrow services
            </h2>
            <p className="mt-2">
              {brandConfig.name} facilitates startup team discovery and project collaboration only.
              We do not process payments, hold escrow funds, broker investments, or transfer equity.
              Any founder/collaborator agreement should be formalized independently with counsel.
            </p>
          </section>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              3. User content &amp; confidentiality
            </h2>
            <p className="mt-2">
              You retain ownership of content you submit. You are responsible for ensuring your
              submissions do not infringe third-party rights or violate applicable law. Review our{" "}
              <Link href="/guidelines" className="text-lime hover:underline">
                Community Guidelines
              </Link>{" "}
              for acceptable conduct.
            </p>
          </section>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              4. Matching disclaimer
            </h2>
            <p className="mt-2">
              Compatibility scores are deterministic rule-based indicators designed solely to aid
              discovery and never constitute a guarantee of team fit or business success.
            </p>
          </section>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              5. Moderation &amp; account restrictions
            </h2>
            <p className="mt-2">
              Accounts or listings violating these terms or applicable Indian law may be suspended,
              removed, or escalated with evidence preservation. Affected users may submit an appeal.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

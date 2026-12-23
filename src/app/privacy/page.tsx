import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { brandConfig } from "@/lib/config/brand";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft)",
  description: `Draft privacy notice for ${brandConfig.name}, prepared for Indian legal counsel review.`,
};

export default async function PrivacyPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <Badge variant="warning">Draft 0.1.0 — Not legally approved yet</Badge>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          This draft notice describes how {brandConfig.name} is engineered to process personal data.
          It is prepared for readiness with the Digital Personal Data Protection Act, 2023 and DPDP
          Rules, 2025 (including phased commencement provisions), and MUST be reviewed and approved
          by qualified Indian legal counsel prior to public launch.
        </p>

        <div className="mt-10 space-y-6 text-sm leading-relaxed text-[var(--muted)]">
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              1. Minimal data collection
            </h2>
            <p className="mt-2">
              Google Sign-In requests only <code className="text-[var(--fg)]">openid</code>,{" "}
              <code className="text-[var(--fg)]">email</code>, and{" "}
              <code className="text-[var(--fg)]">profile</code> scopes. We do not access Gmail,
              Drive, or Contacts. We do not collect government ID numbers, full birth dates, or
              precise GPS locations. Onboarding uses an 18+ eligibility confirmation only.
            </p>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              2. Purpose limitation &amp; unbundled consent
            </h2>
            <p className="mt-2">
              Profile and startup data are processed solely to operate team discovery, deterministic
              matching, messaging, and workspaces. Optional product-update communications require
              separate unbundled consent stored in append-only consent records.
            </p>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              3. Infrastructure &amp; data location notice
            </h2>
            <p className="mt-2">
              Primary database deployment is targeted for Supabase PostgreSQL in Mumbai (
              <code className="text-[var(--fg)]">ap-south-1</code>) and application hosting for
              Google Cloud Run in Mumbai (<code className="text-[var(--fg)]">asia-south1</code>).
              Operators must independently verify the actual storage locations of provider-managed
              logs, auth records, backups, and CDN/subprocessor records before launch.
            </p>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              4. Your controls &amp; rights
            </h2>
            <p className="mt-2">
              Authenticated members can update visibility, export personal data in JSON format,
              submit correction or grievance requests, withdraw optional consent, and initiate
              account deletion from{" "}
              <Link href="/settings" className="text-lime hover:underline">
                Account Settings
              </Link>
              .
            </p>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
              5. Security logs &amp; retention
            </h2>
            <p className="mt-2">
              Security events are configured with hash-based IP minimization and configurable
              retention (180-day minimum alignment for applicable CERT-In directions; 365-day
              default for DPDP Rule 6 readiness). Private message bodies and OAuth tokens are never
              written to application logs.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

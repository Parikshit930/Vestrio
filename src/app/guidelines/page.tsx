import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Community Guidelines",
  description: "Community standards for safe, honest startup collaboration on Vestrio.",
};

const RULES = [
  {
    title: "1. Honest representation only",
    body: "Do not impersonate individuals, companies, or investors. Do not create fake startup listings or misrepresent skills, availability, or compensation terms.",
  },
  {
    title: "2. Respect confidential ideas & IP",
    body: "Do not copy, leak, or republish confidential startup details shared in applications, private messages, or team workspaces. Respect intellectual property rights.",
  },
  {
    title: "3. No spam, scams, or unsolicited pitches",
    body: "Use connection requests and startup applications respectfully. Automated scraping, repeated unwanted invitations, fraudulent investment schemes, or phishing are strictly prohibited.",
  },
  {
    title: "4. Zero harassment or unlawful content",
    body: "Harassment, hate speech, threats, defamatory statements, or any content unlawful under applicable Indian law may result in immediate removal, account suspension, evidence preservation, and lawful reporting.",
  },
  {
    title: "5. Clear compensation & equity discussions",
    body: "Vestrio does not execute equity transfers or payments. Discuss expectations transparently in writing and seek independent legal advice before signing formal agreements.",
  },
  {
    title: "6. Reporting & appeals",
    body: "Members can block accounts and submit reports for review. Moderation actions are recorded in an append-only audit log and may be appealed through our review process.",
  },
];

export default async function GuidelinesPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Badge variant="warning">Draft — Counsel review pending</Badge>
        </div>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
          Community Guidelines
        </h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Draft standards governing conduct on Vestrio. Final wording requires review by qualified
          Indian legal counsel before public launch.
        </p>

        <div className="mt-10 space-y-6">
          {RULES.map((rule) => (
            <section
              key={rule.title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-lime" />
                <h2 className="font-display text-lg font-semibold">{rule.title}</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{rule.body}</p>
            </section>
          ))}
        </div>

        <p className="mt-10 text-sm text-[var(--muted)]">
          To report a violation, use the reporting tools inside your account or review our{" "}
          <Link href="/contact" className="text-lime hover:underline">
            Grievance &amp; Contact page
          </Link>
          .
        </p>
      </main>
      <Footer />
    </div>
  );
}

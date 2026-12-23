import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ShieldAlert, FileWarning, Info } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { brandConfig } from "@/lib/config/brand";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact channels, grievance officer details, and security reporting for ${brandConfig.name}.`,
};

export default async function ContactPage() {
  const session = await getOptionalSession();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar isAuthenticated={Boolean(session)} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
          Contact &amp; Grievance
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">Get in touch</h1>
        <p className="mt-3 text-[var(--muted)]">
          Support, grievance redressal, and security incident contact channels for{" "}
          {brandConfig.name}.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-[var(--fg)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            Formal entity registration, postal address, and appointed grievance officer details must
            be configured via environment variables and verified with legal counsel prior to public
            launch. No placeholder names or fabricated addresses are shown here.
          </span>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <Mail className="h-5 w-5 text-lime" />
              <CardTitle className="mt-2">General Support</CardTitle>
              <CardDescription>Account help and platform questions.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">
              {brandConfig.supportEmail ? (
                <a
                  href={`mailto:${brandConfig.supportEmail}`}
                  className="font-medium text-lime hover:underline break-all"
                >
                  {brandConfig.supportEmail}
                </a>
              ) : (
                <span className="text-[var(--muted)]">Pending configuration (`NEXT_PUBLIC_BRAND_SUPPORT_EMAIL`)</span>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <FileWarning className="h-5 w-5 text-lime" />
              <CardTitle className="mt-2">Grievance Officer</CardTitle>
              <CardDescription>Content complaints &amp; DPDP privacy requests.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="text-[var(--muted)]">Name: </span>
                <span>{brandConfig.grievanceOfficerName || "Pending formal appointment"}</span>
              </p>
              <p>
                <span className="text-[var(--muted)]">Email: </span>
                {brandConfig.grievanceEmail ? (
                  <a
                    href={`mailto:${brandConfig.grievanceEmail}`}
                    className="font-medium text-lime hover:underline break-all"
                  >
                    {brandConfig.grievanceEmail}
                  </a>
                ) : (
                  <span className="text-[var(--muted)]">Pending configuration</span>
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <ShieldAlert className="h-5 w-5 text-lime" />
              <CardTitle className="mt-2">Security Reports</CardTitle>
              <CardDescription>Responsible disclosure &amp; incident contact.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">
              {brandConfig.securityEmail ? (
                <a
                  href={`mailto:${brandConfig.securityEmail}`}
                  className="font-medium text-lime hover:underline break-all"
                >
                  {brandConfig.securityEmail}
                </a>
              ) : (
                <span className="text-[var(--muted)]">Pending configuration (`NEXT_PUBLIC_BRAND_SECURITY_EMAIL`)</span>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mt-8">
          <CardContent className="p-6 text-sm text-[var(--muted)] space-y-2">
            <p>
              <strong className="text-[var(--fg)]">Registered entity: </strong>
              {brandConfig.legalEntityName || "Pending trademark clearance and entity registration"}
            </p>
            <p>
              <strong className="text-[var(--fg)]">Registered address: </strong>
              {brandConfig.legalEntityAddress || "Pending formal configuration"}
            </p>
            <p className="pt-2">
              Signed-in users can also submit tracked privacy requests, data exports, and safety
              reports directly from{" "}
              <Link href="/settings" className="text-lime hover:underline">
                Account Settings
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

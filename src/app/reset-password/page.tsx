import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card, CardContent } from "@/components/ui/card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { VestrioLogo } from "@/components/brand/vestrio-logo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your Vestrio account.",
};

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="vestrio-grid vestrio-glow flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <Card className="border-[var(--border)] bg-[var(--surface)]/95 shadow-2xl">
            <CardContent className="p-8 space-y-6">
              <div className="flex flex-col items-center text-center">
                <VestrioLogo size="lg" showText={false} />
                <h1 className="mt-4 font-display text-2xl font-bold">Set a new password</h1>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Choose a strong password of at least 10 characters.
                </p>
              </div>
              <ResetPasswordForm />
              <p className="text-center text-xs text-[var(--muted)]">
                <Link href="/login" className="hover:underline">
                  Back to sign in
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-lime">
          <Compass className="h-7 w-7" />
        </span>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-widest text-lime">
          404 — Route not found
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
          This page doesn&apos;t exist yet
        </h1>
        <p className="mt-3 max-w-md text-sm text-[var(--muted)]">
          The startup, profile, or page you were looking for may have been moved, set to private, or
          removed.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="lime">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Return home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/startups">Explore Startups</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

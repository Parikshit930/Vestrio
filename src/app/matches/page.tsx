import { ProtectedLayout } from "@/components/layout/protected-layout";
import { MatchesView } from "@/components/marketplace/matches-view";

export default function MatchesPage() {
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Explainable Matching
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Your Matches</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Startup opportunities scored transparently against your profile and preferences.
          </p>
        </div>
        <MatchesView />
      </div>
    </ProtectedLayout>
  );
}

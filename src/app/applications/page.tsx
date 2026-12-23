import { ProtectedLayout } from "@/components/layout/protected-layout";
import { ApplicationsView } from "@/components/collaboration/applications-view";

export default function ApplicationsPage() {
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Recruiting
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Applications</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track startups you applied to and review builders applying to your ventures.
          </p>
        </div>
        <ApplicationsView />
      </div>
    </ProtectedLayout>
  );
}

import { ProtectedLayout } from "@/components/layout/protected-layout";
import { WorkspacesListView } from "@/components/collaboration/workspaces-list-view";

export default function WorkspacesPage() {
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Execution
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Team Workspaces</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Private, member-isolated hubs for tasks, milestones, announcements, and links.
          </p>
        </div>
        <WorkspacesListView />
      </div>
    </ProtectedLayout>
  );
}

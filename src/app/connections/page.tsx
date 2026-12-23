import { ProtectedLayout } from "@/components/layout/protected-layout";
import { ConnectionsView } from "@/components/collaboration/connections-view";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  const session = await getOptionalSession();
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Network
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Connections</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage connection requests, invitations, and collaborators.
          </p>
        </div>
        <ConnectionsView currentUserId={session?.userId ?? ""} />
      </div>
    </ProtectedLayout>
  );
}

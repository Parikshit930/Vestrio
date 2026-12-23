import { ProtectedLayout } from "@/components/layout/protected-layout";
import { NotificationsView } from "@/components/collaboration/notifications-view";

export default function NotificationsPage() {
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Inbox
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            In-app updates. Email delivery remains disabled until a provider is configured.
          </p>
        </div>
        <NotificationsView />
      </div>
    </ProtectedLayout>
  );
}

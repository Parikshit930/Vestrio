import { ProtectedLayout } from "@/components/layout/protected-layout";
import { SettingsView } from "@/components/settings/settings-view";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getOptionalSession();
  return (
    <ProtectedLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Account &amp; Privacy
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage profile visibility, preferences, data exports, grievances, and deletion.
          </p>
        </div>
        <SettingsView initialProfile={session?.profile ?? null} />
      </div>
    </ProtectedLayout>
  );
}

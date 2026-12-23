import { redirect } from "next/navigation";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { AdminConsole } from "@/components/admin/admin-console";
import { getOptionalSession, isStaffRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getOptionalSession();
  if (!session) redirect("/login?next=/admin");
  if (!isStaffRole(session.roles)) redirect("/dashboard");

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-warning">
            Restricted Operations
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Admin Console</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Protected by server-side RBAC, AAL2 MFA enforcement, and append-only audit logging.
          </p>
        </div>
        <AdminConsole />
      </div>
    </ProtectedLayout>
  );
}

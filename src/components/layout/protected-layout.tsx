import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { LiveActivityProvider } from "@/components/providers/live-activity-provider";
import { getOptionalSession, isStaffRole } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }

  let unreadNotifications = 0;
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", session.userId)
      .eq("is_read", false);
    unreadNotifications = count ?? 0;
  }

  return (
    <Suspense fallback={null}>
      <LiveActivityProvider
        userId={session.userId}
        initialUnreadNotifications={unreadNotifications}
      >
        <AppShell
          user={{
            fullName: session.profile?.full_name || "Vestrio Member",
            email: session.email,
            avatarUrl: session.profile?.avatar_url ?? null,
            isStaff: isStaffRole(session.roles),
            unreadNotifications,
          }}
        >
          {children}
        </AppShell>
      </LiveActivityProvider>
    </Suspense>
  );
}

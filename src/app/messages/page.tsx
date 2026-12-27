import { Suspense } from "react";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { MessagesView } from "@/components/collaboration/messages-view";
import { getOptionalSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const session = await getOptionalSession();
  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-lime">
            Vestrio Encrypted Chat
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Chat Hub</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Open Community Lounge for all members, auto-created private team groups, and encrypted direct chats.
          </p>
        </div>
        <Suspense fallback={<p className="text-sm text-[var(--muted)]">Loading messages...</p>}>
          <MessagesView currentUserId={session?.userId ?? ""} />
        </Suspense>
      </div>
    </ProtectedLayout>
  );
}

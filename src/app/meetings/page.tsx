import type { Metadata } from "next";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { MeetingsView } from "@/components/meetings/meetings-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meetings",
  description: "Schedule private team calls and startup pitch sessions with verified links.",
};

export default async function MeetingsPage() {
  return (
    <ProtectedLayout>
      <MeetingsView />
    </ProtectedLayout>
  );
}

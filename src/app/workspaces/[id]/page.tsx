import { notFound } from "next/navigation";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { WorkspaceDetailView } from "@/components/collaboration/workspace-detail-view";
import { isValidUuid } from "@/lib/api/response";

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) notFound();
  return (
    <ProtectedLayout>
      <WorkspaceDetailView workspaceId={id} />
    </ProtectedLayout>
  );
}

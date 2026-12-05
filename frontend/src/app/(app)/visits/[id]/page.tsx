import { VisitWorkspace } from "@/components/visits/visit-workspace";
import { requireRole } from "@/lib/server/role";

export default async function VisitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("doctor");
  const { id } = await params;
  return <VisitWorkspace visitId={id} />;
}

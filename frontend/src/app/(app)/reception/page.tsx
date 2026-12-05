import { WorkspaceOverview } from "@/components/dashboard/workspace-overview";
import { requireRole } from "@/lib/server/role";

export default async function ReceptionPage() {
  await requireRole("registrar");
  return <WorkspaceOverview />;
}

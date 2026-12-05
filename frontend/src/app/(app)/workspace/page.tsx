import { WorkspaceOverview } from "@/components/dashboard/workspace-overview";
import { requireRole } from "@/lib/server/role";

export default async function DoctorWorkspacePage() {
  await requireRole("doctor");
  return <WorkspaceOverview />;
}

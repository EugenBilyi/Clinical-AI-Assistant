import { getTranslations } from "next-intl/server";

import { AuditView } from "@/components/admin/audit-view";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function AuditPage() {
  await requireRole("administrator");
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.audit")} description={t("admin.auditHint")} />
      <AuditView />
    </>
  );
}

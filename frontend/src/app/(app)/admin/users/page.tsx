import { getTranslations } from "next-intl/server";

import { UsersView } from "@/components/admin/users-view";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function UsersPage() {
  await requireRole("administrator");
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.users")} description={t("admin.usersHint")} />
      <UsersView />
    </>
  );
}

import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/ui/page-header";
import { NewVisitForm } from "@/components/visits/new-visit-form";
import { requireRole } from "@/lib/server/role";

export default async function NewVisitPage() {
  await requireRole("doctor");
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("visits.new")} description={t("visits.newHint")} />
      <NewVisitForm />
    </>
  );
}

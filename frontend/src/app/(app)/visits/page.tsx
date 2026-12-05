import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { VisitList } from "@/components/visits/visit-list";
import { requireRole } from "@/lib/server/role";

export default async function VisitsPage() {
  await requireRole("doctor");
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("visits.title")}
        description={t("visits.subtitle")}
        actions={
          <Link href="/visits/new">
            <Button>
              <Plus className="size-4" />
              {t("visits.new")}
            </Button>
          </Link>
        }
      />
      <VisitList />
    </>
  );
}

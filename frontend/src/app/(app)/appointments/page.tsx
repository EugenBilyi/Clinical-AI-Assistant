import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { AppointmentList } from "@/components/appointments/appointment-list";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function AppointmentsPage() {
  await requireRole("registrar", "doctor");
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("appointments.title")}
        description={t("appointments.subtitle")}
        actions={
          <Link href="/appointments/new">
            <Button>
              <Plus className="size-4" />
              {t("appointments.new")}
            </Button>
          </Link>
        }
      />
      <AppointmentList />
    </>
  );
}

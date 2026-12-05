import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { PatientTable } from "@/components/patients/patient-table";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function PatientsPage() {
  const user = await requireRole("registrar", "doctor");
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        title={t("patients.title")}
        description={t("patients.subtitle")}
        actions={
          user.role_code === "registrar" ? (
            <Link href="/patients/new">
              <Button>
                <Plus className="size-4" />
                {t("patients.new")}
              </Button>
            </Link>
          ) : undefined
        }
      />
      <PatientTable />
    </>
  );
}

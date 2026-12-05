import { getTranslations } from "next-intl/server";

import { PatientForm } from "@/components/patients/patient-form";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function NewPatientPage() {
  await requireRole("registrar");
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("patientForm.newTitle")}
        description={t("patientForm.newSubtitle")}
      />
      <PatientForm />
    </>
  );
}

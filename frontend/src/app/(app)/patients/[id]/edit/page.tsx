import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";

import { PatientForm } from "@/components/patients/patient-form";
import { PageHeader } from "@/components/ui/page-header";
import type { PatientDetail } from "@/lib/api/types";
import { requireRole } from "@/lib/server/role";

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("registrar");
  const { id } = await params;
  const token = (await cookies()).get("nis_session")?.value;
  const response = await fetch(
    `${process.env.BACKEND_URL ?? "http://localhost:8000"}/api/patients/${id}`,
    {
      headers: { Cookie: `nis_session=${token}` },
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("Patient not found");
  const patient = (await response.json()) as PatientDetail;
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        title={t("patientForm.editTitle")}
        description={`${patient.first_name} ${patient.last_name}`}
      />
      <PatientForm patient={patient} />
    </>
  );
}

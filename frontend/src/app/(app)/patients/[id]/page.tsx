import { PatientDetailView } from "@/components/patients/patient-detail";
import { requireRole } from "@/lib/server/role";

export default async function PatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("registrar", "doctor");
  const { id } = await params;
  return <PatientDetailView patientId={id} />;
}

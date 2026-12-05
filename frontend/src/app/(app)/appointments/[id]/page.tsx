import { AppointmentDetail } from "@/components/appointments/appointment-detail";
import { requireRole } from "@/lib/server/role";

export default async function AppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("registrar", "doctor");
  const { id } = await params;
  return <AppointmentDetail appointmentId={id} />;
}

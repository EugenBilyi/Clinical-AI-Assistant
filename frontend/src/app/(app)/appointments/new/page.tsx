import { getTranslations } from "next-intl/server";

import { AppointmentForm } from "@/components/appointments/appointment-form";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/server/role";

export default async function NewAppointmentPage() {
  await requireRole("registrar", "doctor");
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={t("appointments.new")}
        description={t("appointments.subtitle")}
      />
      <AppointmentForm />
    </>
  );
}

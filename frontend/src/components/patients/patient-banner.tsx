import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import type { ClinicalProfile } from "@/components/patients/hooks/use-patient-detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PatientDetail, RoleCode } from "@/lib/api/types";

export function PatientBanner({
  patient,
  role,
  clinicalProfile,
}: {
  patient: PatientDetail;
  role: RoleCode;
  clinicalProfile?: ClinicalProfile;
}) {
  const t = useTranslations();
  const identifier = patient.identifiers.find((item) => item.is_active);
  const age =
    new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear();

  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5 md:p-6">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-teal-50 text-xl font-bold text-teal-800">
            {patient.first_name.charAt(0)}
            {patient.last_name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-950">
                {patient.first_name} {patient.last_name}
              </h1>
              {clinicalProfile && (
                <AllergyBadge
                  status={clinicalProfile.allergy_profile.status}
                  count={clinicalProfile.allergy_profile.allergies.length}
                />
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {age} {t("patientDetail.years")} ·{" "}
              {t(`patientForm.genderOptions.${patient.gender}`)}
            </p>
            <p className="mt-2 font-mono text-xs text-slate-600">
              {identifier?.identifier_value ?? patient.id}
            </p>
          </div>
        </div>
        {role === "registrar" && (
          <Link href={`/patients/${patient.id}/edit`}>
            <Button variant="secondary">
              <Pencil className="size-4" />
              {t("patientDetail.edit")}
            </Button>
          </Link>
        )}
      </div>
    </section>
  );
}

function AllergyBadge({
  status,
  count,
}: {
  status: ClinicalProfile["allergy_profile"]["status"];
  count: number;
}) {
  const t = useTranslations();
  const label =
    status === "allergies_known"
      ? t("clinical.knownAllergyCount", { count })
      : status === "unknown"
        ? t("clinical.allergyStatus.unknownBadge")
        : t(`clinical.allergyStatus.${status}`);
  const variant =
    status === "allergies_known"
      ? "danger"
      : status === "unknown"
        ? "warning"
        : "success";
  return <Badge variant={variant}>{label}</Badge>;
}

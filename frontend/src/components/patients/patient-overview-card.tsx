"use client";

import { CalendarDays, ContactRound, FileHeart, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { PatientDetail } from "@/lib/api/types";
import { useSession } from "@/components/providers/session-provider";
import { formatDate } from "@/lib/utils";

export function PatientOverviewCard({ patient }: { patient: PatientDetail }) {
  const t = useTranslations();
  const user = useSession();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5 md:p-6">
      <h2 className="font-semibold text-slate-950">
        {t("patientDetail.overview")}
      </h2>
      <dl className="mt-5 grid gap-5 sm:grid-cols-2">
        <DetailItem icon={CalendarDays} label={t("patients.dateOfBirth")}>
          {formatDate(patient.date_of_birth, user.date_format)}
        </DetailItem>
        <DetailItem icon={Phone} label={t("patients.phone")}>
          {patient.phone_e164 ?? "—"}
        </DetailItem>
        <DetailItem icon={ContactRound} label={t("auth.email")}>
          {patient.email ?? "—"}
        </DetailItem>
        <DetailItem icon={FileHeart} label={t("patientDetail.insurance")}>
          {patient.insurance_name ??
            t(`patientDetail.insuranceStatus.${patient.insurance_status}`)}
          {patient.insurance_code && (
            <span className="ml-1 text-slate-400">
              · {patient.insurance_code}
            </span>
          )}
        </DetailItem>
      </dl>
    </section>
  );
}

function DetailItem({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Phone;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500">
        <Icon className="size-4" />
      </span>
      <div>
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm font-medium text-slate-800">{children}</dd>
      </div>
    </div>
  );
}

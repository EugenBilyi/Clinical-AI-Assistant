import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import type { Patient } from "@/lib/api/types";

export function PatientTableRow({ patient }: { patient: Patient }) {
  const t = useTranslations();
  return (
    <tr className="group hover:bg-slate-50/80">
      <td className="px-5 py-4">
        <Link
          href={`/patients/${patient.id}`}
          className="font-semibold text-slate-900 hover:text-[var(--accent)]"
        >
          {patient.first_name} {patient.last_name}
        </Link>
        <p className="mt-0.5 text-xs text-slate-400">
          {t(`patientForm.genderOptions.${patient.gender}`)}
        </p>
      </td>
      <td className="px-5 py-4 text-sm text-slate-600">
        {new Date(patient.date_of_birth).toLocaleDateString()}
      </td>
      <td className="px-5 py-4">
        <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700">
          {patient.active_identifier ?? "—"}
        </span>
      </td>
      <td className="px-5 py-4 text-sm text-slate-600">
        {patient.phone_e164 ?? "—"}
      </td>
      <td className="px-5 py-4 text-sm text-slate-600">
        {patient.email ?? "—"}
      </td>
      <td className="px-5 py-4">
        <Link
          href={`/patients/${patient.id}`}
          aria-label={t("patients.details")}
          className="grid size-8 place-items-center rounded-lg text-slate-400 group-hover:bg-white group-hover:text-[var(--accent)]"
        >
          <ChevronRight className="size-4" />
        </Link>
      </td>
    </tr>
  );
}

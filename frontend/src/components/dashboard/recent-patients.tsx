import { useTranslations } from "next-intl";
import Link from "next/link";

import type { Patient } from "@/lib/api/types";

export function RecentPatients({ patients }: { patients: Patient[] }) {
  const t = useTranslations();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">
          {t("dashboard.recentPatients")}
        </h2>
      </div>
      <div className="divide-y divide-slate-100">
        {patients.slice(0, 6).map((patient) => (
          <Link
            href={`/patients/${patient.id}`}
            key={patient.id}
            className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">
              {patient.first_name.charAt(0)}
              {patient.last_name.charAt(0)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {patient.first_name} {patient.last_name}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {patient.active_identifier ?? patient.phone_e164}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

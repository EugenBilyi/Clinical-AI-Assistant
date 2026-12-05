import { useTranslations } from "next-intl";

import type { VitalSign } from "@/components/visits/hooks/use-vitals";

export function VitalsTable({ vitals }: { vitals: VitalSign[] }) {
  const t = useTranslations();
  return (
    <div className="overflow-x-auto border-t border-slate-100">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-5 py-3">{t("clinical.measuredAt")}</th>
            <th className="px-5 py-3">{t("clinical.bloodPressure")}</th>
            <th className="px-5 py-3">{t("clinical.pulse")}</th>
            <th className="px-5 py-3">{t("clinical.height")}</th>
            <th className="px-5 py-3">{t("clinical.weight")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {vitals.map((vital) => (
            <tr key={vital.id}>
              <td className="px-5 py-3 text-slate-500">
                {new Date(vital.measured_at).toLocaleString()}
              </td>
              <td className="px-5 py-3 font-medium">
                {vital.systolic_blood_pressure ?? "—"}/
                {vital.diastolic_blood_pressure ?? "—"}
              </td>
              <td className="px-5 py-3">{vital.pulse ?? "—"}</td>
              <td className="px-5 py-3">{vital.height_cm ?? "—"}</td>
              <td className="px-5 py-3">{vital.weight_kg ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

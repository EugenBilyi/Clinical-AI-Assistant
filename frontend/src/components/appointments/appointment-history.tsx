import { History } from "lucide-react";
import { useTranslations } from "next-intl";

import type { AppointmentHistoryItem } from "@/components/appointments/hooks/use-appointment-detail";

export function AppointmentHistory({
  items,
}: {
  items: AppointmentHistoryItem[];
}) {
  const t = useTranslations();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5 md:p-6">
      <div className="flex items-center gap-2">
        <History className="size-4 text-slate-400" />
        <h2 className="font-semibold">{t("appointments.history")}</h2>
      </div>
      <div className="mt-5 space-y-5">
        {items.map((item) => (
          <div key={item.id} className="flex gap-4">
            <span className="mt-1 size-2 rounded-full bg-teal-500" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                {t.has(`appointments.historyActions.${item.action}`)
                  ? t(`appointments.historyActions.${item.action}`)
                  : item.action}
                {item.field_name && t.has(`appointments.historyFields.${item.field_name}`)
                  ? ` · ${t(`appointments.historyFields.${item.field_name}`)}`
                  : ""}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {item.old_value && `${item.old_value} → `}
                {item.new_value}
              </p>
              {item.reason && (
                <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
              )}
              <p className="mt-1 text-[11px] text-slate-400">
                {new Date(item.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

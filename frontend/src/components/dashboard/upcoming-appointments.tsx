import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { Appointment, DateFormat } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

export function UpcomingAppointments({
  appointments,
  isLoading,
  dateFormat,
}: {
  appointments: Appointment[];
  isLoading: boolean;
  dateFormat: DateFormat;
}) {
  const t = useTranslations();
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">
          {t("dashboard.upcoming")}
        </h2>
        <Link
          href="/appointments"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"
        >
          {t("common.viewAll")}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="divide-y divide-slate-100">
        {appointments.slice(0, 6).map((appointment) => (
          <Link
            href={`/appointments/${appointment.id}`}
            key={appointment.id}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {appointment.patient_name}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">
                {appointment.reason} · {appointment.doctor_name}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs text-slate-500">
                {formatDate(appointment.start_at, dateFormat)}
              </p>
              <p className="text-sm font-medium text-slate-700">
                {new Date(appointment.start_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <Badge
                className="mt-1"
                variant={appointment.status === "arrived" ? "success" : "info"}
              >
                {t(`appointments.status.${appointment.status}`)}
              </Badge>
            </div>
          </Link>
        ))}
        {!isLoading && appointments.length === 0 && (
          <div className="px-5 py-12 text-center text-sm text-slate-500">
            {t("common.noResults")}
          </div>
        )}
      </div>
    </section>
  );
}

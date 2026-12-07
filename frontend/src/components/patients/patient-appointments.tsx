"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { Appointment } from "@/lib/api/types";
import { useSession } from "@/components/providers/session-provider";
import { formatDate } from "@/lib/utils";

export function PatientAppointments({
  patientId,
  appointments,
  isLoading,
}: {
  patientId: string;
  appointments: Appointment[];
  isLoading: boolean;
}) {
  const t = useTranslations();
  const user = useSession();
  return (
    <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-950">
          {t("dashboard.upcoming")}
        </h2>
        <Link
          href={`/appointments/new?patientId=${patientId}`}
          className="text-xs font-semibold text-[var(--accent)]"
        >
          {t("appointments.new")}
        </Link>
      </div>
      <div className="divide-y divide-slate-100">
        {appointments.slice(0, 8).map((appointment) => (
          <Link
            href={`/appointments/${appointment.id}`}
            key={appointment.id}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {appointment.reason}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {appointment.doctor_name}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-700">
                {formatDate(appointment.start_at, user.date_format)}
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
        {!isLoading && !appointments.length && (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            {t("common.noResults")}
          </p>
        )}
      </div>
    </section>
  );
}

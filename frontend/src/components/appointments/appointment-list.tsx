"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/providers/session-provider";
import { api } from "@/lib/api/client";
import type { Appointment } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

export function AppointmentList() {
  const t = useTranslations();
  const user = useSession();
  const [status, setStatus] = useState("all");
  const { data = [], isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => api<Appointment[]>("/api/appointments?limit=200"),
  });
  const visible = useMemo(
    () =>
      status === "all"
        ? data
        : data.filter((appointment) => appointment.status === status),
    [data, status],
  );
  const grouped = visible.reduce<Record<string, Appointment[]>>(
    (result, appointment) => {
      const day = appointment.start_at.slice(0, 10);
      result[day] = [...(result[day] ?? []), appointment];
      return result;
    },
    {},
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", "planned", "arrived", "fulfilled"].map((item) => (
            <button
              key={item}
              onClick={() => setStatus(item)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold ${
                status === item
                  ? "bg-slate-900 text-white"
                  : "border border-[var(--border)] bg-white text-slate-600"
              }`}
            >
              {item === "all"
                ? t("common.all")
                : t(`appointments.status.${item}`)}
            </button>
          ))}
        </div>
      </div>

      {isLoading &&
        Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-20 animate-pulse rounded-xl bg-white" />
        ))}
      {!isLoading &&
        Object.entries(grouped).map(([day, appointments]) => (
          <section
            key={day}
            className="overflow-hidden rounded-xl border border-[var(--border)] bg-white"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
              <CalendarDays className="size-4 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {formatDate(day, user.date_format)} ·{" "}
                {new Date(`${day}T00:00:00`).toLocaleDateString(undefined, {
                  weekday: "long",
                })}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {appointments.map((appointment) => (
                <Link
                  key={appointment.id}
                  href={`/appointments/${appointment.id}`}
                  className="group flex items-center gap-4 px-5 py-4 hover:bg-slate-50"
                >
                  <div className="w-14 shrink-0">
                    <p className="text-base font-semibold text-slate-950">
                      {new Date(appointment.start_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="text-xs text-slate-400">
                      {appointment.duration_minutes} min
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {appointment.patient_name}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {appointment.reason} · {appointment.doctor_name}
                    </p>
                  </div>
                  <AppointmentBadge status={appointment.status} />
                  <ChevronRight className="size-4 text-slate-300 group-hover:text-[var(--accent)]" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      {!isLoading && visible.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          {t("common.noResults")}
        </div>
      )}
    </div>
  );
}

export function AppointmentBadge({
  status,
}: {
  status: Appointment["status"];
}) {
  const t = useTranslations();
  const variant =
    status === "arrived" || status === "fulfilled"
      ? "success"
      : status === "cancelled" || status === "no_show"
        ? "danger"
        : "info";
  return <Badge variant={variant}>{t(`appointments.status.${status}`)}</Badge>;
}

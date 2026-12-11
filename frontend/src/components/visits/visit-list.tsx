"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Stethoscope } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/providers/session-provider";
import { api } from "@/lib/api/client";
import type { Visit } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

export function VisitList() {
  const t = useTranslations();
  const user = useSession();
  const { data = [], isLoading } = useQuery({
    queryKey: ["visits"],
    queryFn: () => api<Visit[]>("/api/visits?limit=200"),
  });
  const grouped = data.reduce((days, visit) => {
    const day = formatDate(visit.started_at ?? visit.created_at, "YYYY-MM-DD");
    const visits = days.get(day) ?? [];
    visits.push(visit);
    days.set(day, visits);
    return days;
  }, new Map<string, Visit[]>());

  return (
    <div className="space-y-2">
      {isLoading &&
        Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-20 animate-pulse rounded-xl bg-slate-50/70" />
        ))}
      {!isLoading && Array.from(grouped, ([day, visits]) => (
        <section key={day} className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-2 text-xs font-semibold text-slate-500">
            {formatDate(day, user.date_format)}
          </div>
          <div className="divide-y divide-slate-100">
            {visits.map((visit) => (
              <Link
                key={visit.id}
                href={`/visits/${visit.id}`}
                className="group flex items-center gap-4 px-5 py-4 hover:bg-slate-50"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700">
                  <Stethoscope className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {visit.patient_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {visit.doctor_name} ·{" "}
                    {new Date(visit.started_at ?? visit.created_at).toLocaleString()}
                  </p>
                </div>
                <VisitBadge status={visit.status} />
                <ChevronRight className="size-4 text-slate-300 group-hover:text-[var(--accent)]" />
              </Link>
            ))}
          </div>
        </section>
      ))}
      {!isLoading && data.length === 0 && (
        <p className="rounded-xl border border-[var(--border)] bg-white py-14 text-center text-sm text-slate-500">
          {t("common.noResults")}
        </p>
      )}
    </div>
  );
}

export function VisitBadge({ status }: { status: Visit["status"] }) {
  const t = useTranslations();
  const variant =
    status === "completed"
      ? "success"
      : status === "discontinued"
        ? "danger"
        : status === "on_hold"
          ? "warning"
          : "info";
  return <Badge variant={variant}>{t(`visits.status.${status}`)}</Badge>;
}

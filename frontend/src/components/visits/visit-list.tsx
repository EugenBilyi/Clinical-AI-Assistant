"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Stethoscope } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api/client";
import type { Visit } from "@/lib/api/types";

export function VisitList() {
  const t = useTranslations();
  const { data = [], isLoading } = useQuery({
    queryKey: ["visits"],
    queryFn: () => api<Visit[]>("/api/visits?limit=200"),
  });

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <div className="divide-y divide-slate-100">
        {isLoading &&
          Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-20 animate-pulse bg-slate-50/70" />
          ))}
        {!isLoading &&
          data.map((visit) => (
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
        {!isLoading && data.length === 0 && (
          <p className="py-14 text-center text-sm text-slate-500">
            {t("common.noResults")}
          </p>
        )}
      </div>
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

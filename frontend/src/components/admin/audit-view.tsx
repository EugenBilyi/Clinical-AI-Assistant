"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";

type AuditEvent = {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  event_type: string;
  patient_id: string | null;
  object_type: string | null;
  object_id: string | null;
  changed_fields: string[] | Record<string, unknown> | null;
  created_at: string;
};

export function AuditView() {
  const t = useTranslations();
  const [eventType, setEventType] = useState("");
  const [patientId, setPatientId] = useState("");
  const [actorId, setActorId] = useState("");
  const params = new URLSearchParams({ limit: "200" });
  if (eventType) params.set("event_type", eventType);
  if (patientId) params.set("patient_id", patientId);
  if (actorId) params.set("actor_id", actorId);
  const query = useQuery({
    queryKey: ["audit", eventType, patientId, actorId],
    queryFn: () => api<AuditEvent[]>(`/api/audit?${params.toString()}`),
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-white p-4 md:grid-cols-3">
        <Input
          placeholder={t("audit.eventType")}
          value={eventType}
          onChange={(event) => setEventType(event.target.value)}
        />
        <Input
          placeholder={t("audit.patientId")}
          value={patientId}
          onChange={(event) => setPatientId(event.target.value)}
        />
        <Input
          placeholder={t("audit.actorId")}
          value={actorId}
          onChange={(event) => setActorId(event.target.value)}
        />
      </div>
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
        <div className="divide-y divide-slate-100">
          {query.data?.map((event) => (
            <div key={event.id} className="flex gap-4 p-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                <ShieldCheck className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold text-slate-800">
                    {event.event_type}
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(event.created_at).toLocaleString()}
                  </p>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {event.actor_email ?? event.actor_id ?? t("audit.system")}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span>
                    {t("audit.object")}: {event.object_type ?? "—"}
                  </span>
                  <span>
                    {t("audit.patient")}: {event.patient_id ?? "—"}
                  </span>
                  {event.changed_fields && (
                    <span>
                      {t("audit.changedFields")}:{" "}
                      {Array.isArray(event.changed_fields)
                        ? event.changed_fields.join(", ")
                        : Object.keys(event.changed_fields).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {!query.isLoading && !query.data?.length && (
            <p className="py-14 text-center text-sm text-slate-500">
              {t("common.noResults")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

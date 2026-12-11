"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchablePicker } from "@/components/ui/searchable-picker";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/utils";

type AuditEvent = {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  event_type: string;
  patient_id: string | null;
  patient_name: string | null;
  object_type: string | null;
  object_id: string | null;
  object_name: string | null;
  changed_fields: string[] | Record<string, unknown> | null;
  created_at: string;
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function AuditView() {
  const t = useTranslations();
  const user = useSession();
  const [eventType, setEventType] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [actorSearch, setActorSearch] = useState("");
  const [filters, setFilters] = useState({ patient: "", actor: "" });
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters({ patient: patientSearch.trim(), actor: actorSearch.trim() });
    }, 300);
    return () => clearTimeout(timer);
  }, [patientSearch, actorSearch]);

  const label = (section: "events" | "objects" | "fields", value: string) => {
    const key = `audit.${section}.${value.replaceAll(".", "_")}`;
    return t.has(key) ? t(key) : value;
  };
  const types = useQuery({
    queryKey: ["audit-event-types"],
    queryFn: () => api<string[]>("/api/audit/event-types"),
  });
  const params = new URLSearchParams({ limit: "200" });
  if (eventType) params.set("event_type", eventType);
  if (filters.patient) params.set("patient_search", filters.patient);
  if (filters.actor) params.set("actor_search", filters.actor);
  const query = useQuery({
    queryKey: ["audit", eventType, filters.patient, filters.actor],
    queryFn: () => api<AuditEvent[]>(`/api/audit?${params.toString()}`),
  });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-white p-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="audit-event-search">
            {t("audit.eventType")}
          </label>
          <SearchablePicker
            value={eventType}
            selectedLabel={eventType ? label("events", eventType) : ""}
            options={types.data?.map((type) => ({
              id: type,
              label: label("events", type),
            })).filter((option) => normalize(`${option.label} ${option.id}`).includes(normalize(eventSearch.trim())))}
            search={eventSearch}
            onSearchChange={setEventSearch}
            onChange={setEventType}
            onBlur={() => {}}
            placeholder={t("audit.allEvents")}
            invalid={false}
            loading={types.isLoading}
            error={types.isError}
            inputId="audit-event-search"
          />
          {eventType && (
            <Button size="sm" variant="ghost" onClick={() => setEventType("")}>
              {t("audit.clearEvent")}
            </Button>
          )}
        </div>
        <label className="block text-sm font-semibold">
          {t("audit.patient")}
          <Input
            className="mt-1"
            placeholder={t("audit.patientSearch")}
            value={patientSearch}
            onChange={(event) => setPatientSearch(event.target.value)}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t("audit.actor")}
          <Input
            className="mt-1"
            placeholder={t("audit.actorSearch")}
            value={actorSearch}
            onChange={(event) => setActorSearch(event.target.value)}
          />
        </label>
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
                  <p className="text-sm font-semibold text-slate-800">
                    {label("events", event.event_type)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(event.created_at, user.date_format)}{" "}
                    {new Date(event.created_at).toLocaleTimeString()}
                  </p>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {event.actor_name ?? event.actor_email ?? event.actor_id ?? t("audit.system")}
                  {event.actor_name && event.actor_email && ` (${event.actor_email})`}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>
                    {t("audit.object")}: {event.object_type ? label("objects", event.object_type) : "—"}
                    {event.object_name && ` · ${event.object_name}`}
                  </span>
                  <span>
                    {t("audit.patient")}: {event.patient_name ?? event.patient_id ?? "—"}
                  </span>
                  {event.changed_fields && (
                    <span>
                      {t("audit.changedFields")}:{" "}
                      {(Array.isArray(event.changed_fields)
                        ? event.changed_fields
                        : Object.keys(event.changed_fields))
                        .map((field) => label("fields", field)).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {query.isLoading && <p className="p-5 text-sm text-slate-500">{t("common.loading")}</p>}
          {query.isError && <p role="alert" className="p-5 text-sm text-red-600">{t("errors.request_error")}</p>}
          {!query.isLoading && !query.isError && query.data?.length === 0 && (
            <p className="py-14 text-center text-sm text-slate-500">{t("common.noResults")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

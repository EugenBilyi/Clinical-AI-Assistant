"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, Pause, Play, Square, Stethoscope } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { ClinicalProfilePanel } from "@/components/visits/clinical-profile-panel";
import { MedicalRecordPanel } from "@/components/visits/medical-record-panel";
import { VitalsPanel } from "@/components/visits/vitals-panel";
import { VisitBadge } from "@/components/visits/visit-list";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form/form-field";
import { api, apiMutation } from "@/lib/api/client";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import type { Visit } from "@/lib/api/types";

export function VisitWorkspace({ visitId }: { visitId: string }) {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const user = useSession();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"record" | "vitals" | "profile">("record");
  const [discontinue, setDiscontinue] = useState(false);
  const [reason, setReason] = useState("");
  const query = useQuery({
    queryKey: ["visit", visitId],
    queryFn: () => api<Visit>(`/api/visits/${visitId}`),
  });
  const visit = query.data;
  if (!visit) return <div className="h-72 animate-pulse rounded-xl bg-white" />;
  const canEdit =
    visit.doctor_id === user.id &&
    (visit.status === "in_progress" || visit.status === "on_hold");

  async function transition(status: string, transitionReason?: string) {
    try {
      await apiMutation(`/api/visits/${visitId}/status`, "POST", {
        status,
        reason: transitionReason || null,
      });
      setDiscontinue(false);
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["visit", visitId] });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-5 md:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-xl bg-teal-50 text-teal-700">
              <Stethoscope className="size-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-950">
                  {visit.patient_name}
                </h1>
                <VisitBadge status={visit.status} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {visit.doctor_name} ·{" "}
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3.5" />
                  {new Date(visit.started_at ?? visit.created_at).toLocaleString()}
                </span>
              </p>
            </div>
          </div>
          {canEdit && (
            <div className="flex flex-wrap gap-2">
              {visit.status === "in_progress" ? (
                <Button variant="secondary" onClick={() => transition("on_hold")}>
                  <Pause className="size-4" />
                  {t("visits.pause")}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => transition("in_progress")}>
                  <Play className="size-4" />
                  {t("visits.resume")}
                </Button>
              )}
              <Button onClick={() => transition("completed")}>
                {t("visits.complete")}
              </Button>
              <Button variant="danger" onClick={() => setDiscontinue(true)}>
                <Square className="size-4" />
                {t("visits.discontinue")}
              </Button>
            </div>
          )}
        </div>
      </section>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--border)] bg-white p-1">
        {(["record", "vitals", "profile"] as const).map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={`min-w-max rounded-lg px-4 py-2.5 text-sm font-semibold ${
              tab === item
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            {t(`visits.tabs.${item}`)}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">{t("visits.unsavedHint")}</p>
      <div hidden={tab !== "record"}><MedicalRecordPanel key={visit.id} visit={visit} /></div>
      <div hidden={tab !== "vitals"}><VitalsPanel key={visit.id} visit={visit} /></div>
      <div hidden={tab !== "profile"}>
        <ClinicalProfilePanel key={visit.id} patientId={visit.patient_id} />
      </div>

      <Dialog
        open={discontinue}
        onClose={() => {
          setDiscontinue(false);
          setReason("");
        }}
        title={t("visits.discontinue")}
        description={t("visits.discontinueHint")}
      >
        <FormField required label={t("visits.discontinueReason")}>
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            autoFocus
          />
        </FormField>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => {
            setDiscontinue(false);
            setReason("");
          }}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            disabled={!reason.trim()}
            onClick={() => transition("discontinued", reason)}
          >
            {t("visits.discontinue")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

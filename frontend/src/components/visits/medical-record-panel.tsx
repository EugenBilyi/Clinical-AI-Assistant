"use client";

import { CheckCircle2, LoaderCircle, Save } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AmendmentDialog } from "@/components/visits/amendment-dialog";
import { useMedicalRecord } from "@/components/visits/hooks/use-medical-record";
import { MedicalRecordFields } from "@/components/visits/medical-record-fields";
import { Button } from "@/components/ui/button";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import type { Visit } from "@/lib/api/types";

export function MedicalRecordPanel({ visit }: { visit: Visit }) {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const [form, setForm] = useState<Record<string, string>>({});
  const dirty = useRef(false);
  const editVersion = useRef(0);
  const [amendmentDialog, setAmendmentDialog] = useState(false);
  const [amendmentReason, setAmendmentReason] = useState("");
  const { recordQuery, saveMutation, completeMutation } =
    useMedicalRecord(visit.id);

  useEffect(() => {
    const record = recordQuery.data;
    if (!record || dirty.current) return;
    setForm({
      complaints: record.complaints ?? "",
      anamnesis: record.anamnesis ?? "",
      examination: record.examination ?? "",
      diagnosis_text: record.diagnosis_text ?? "",
      diagnosis_icd10_code: record.diagnosis_icd10_code ?? "",
      recommendations: record.recommendations ?? "",
    });
  }, [recordQuery.data]);

  const onError = (error: Error) => toast.error(errorMessage(error));
  const completed = recordQuery.data?.status === "completed";
  const editingAmendment = completed && Boolean(amendmentReason);
  const openVisit = visit.status === "in_progress" || visit.status === "on_hold";

  const save = () => {
    const savedVersion = editVersion.current;
    saveMutation.mutate(
      {
        form,
        amendmentReason: editingAmendment ? amendmentReason : undefined,
      },
      {
        onSuccess: () => {
          if (editVersion.current === savedVersion) dirty.current = false;
          setAmendmentReason("");
          toast.success(t("clinical.saved"));
        },
        onError,
      },
    );
  };
  const complete = () => {
    const savedVersion = editVersion.current;
    completeMutation.mutate(form, {
      onSuccess: () => {
        if (editVersion.current === savedVersion) dirty.current = false;
        toast.success(t("clinical.completed"));
      },
      onError,
    });
  };

  return (
    <section className="rounded-xl border border-[var(--border)] bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-950">
            {t("clinical.medicalRecord")}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {completed ? t("clinical.completedHint") : t("clinical.draftHint")}
          </p>
        </div>
        {completed && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="size-4" />
            {t("clinical.completed")}
          </span>
        )}
      </div>
      <MedicalRecordFields
        form={form}
        onChange={(field, value) => {
          dirty.current = true;
          editVersion.current += 1;
          setForm((current) => ({ ...current, [field]: value }));
        }}
        disabled={
          (completed && !editingAmendment) ||
          saveMutation.isPending ||
          completeMutation.isPending
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <span className="text-xs text-slate-400">
          {recordQuery.data?.updated_at
            ? new Date(recordQuery.data.updated_at).toLocaleTimeString()
            : ""}
        </span>
        <div className="flex gap-2">
          {completed ? (
            editingAmendment ? (
              <>
                <Button variant="secondary" onClick={() => setAmendmentReason("")}>
                  {t("common.cancel")}
                </Button>
                <Button disabled={saveMutation.isPending} onClick={save}>
                  {t("common.save")}
                </Button>
              </>
            ) : (
              <Button variant="secondary" onClick={() => setAmendmentDialog(true)}>
                {t("clinical.amend")}
              </Button>
            )
          ) : (
            <>
              <Button
                variant="secondary"
                disabled={!openVisit || saveMutation.isPending}
                onClick={save}
              >
                {saveMutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {t("clinical.saveDraft")}
              </Button>
              <Button
                disabled={!openVisit || completeMutation.isPending}
                onClick={complete}
              >
                {t("clinical.completeRecord")}
              </Button>
            </>
          )}
        </div>
      </div>
      <AmendmentDialog
        open={amendmentDialog}
        onClose={() => setAmendmentDialog(false)}
        onConfirm={(reason) => {
          setAmendmentDialog(false);
          setAmendmentReason(reason);
        }}
      />
    </section>
  );
}

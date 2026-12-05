"use client";

import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";

const textFields = [
  "complaints",
  "anamnesis",
  "examination",
  "diagnosis_text",
  "recommendations",
] as const;

export function MedicalRecordFields({
  form,
  onChange,
  disabled,
}: {
  form: Record<string, string>;
  onChange: (field: string, value: string) => void;
  disabled: boolean;
}) {
  const t = useTranslations();
  const labels: Record<(typeof textFields)[number], string> = {
    complaints: t("clinical.complaints"),
    anamnesis: t("clinical.anamnesis"),
    examination: t("clinical.examination"),
    diagnosis_text: t("clinical.diagnosis"),
    recommendations: t("clinical.recommendations"),
  };

  return (
    <div className="space-y-5 p-5">
      {textFields.map((field) => (
        <label key={field} className="block space-y-2">
          <span className="text-sm font-semibold text-slate-700">
            {labels[field]}
          </span>
          <textarea
            value={form[field] ?? ""}
            onChange={(event) => onChange(field, event.target.value)}
            disabled={disabled}
            className="min-h-28 w-full resize-y rounded-lg border border-[var(--border)] px-3.5 py-3 text-sm leading-6 outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] disabled:bg-slate-50 disabled:text-slate-600"
          />
        </label>
      ))}
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-slate-700">
          {t("clinical.icd10")}
        </span>
        <Input
          value={form.diagnosis_icd10_code ?? ""}
          onChange={(event) =>
            onChange("diagnosis_icd10_code", event.target.value)
          }
          disabled={disabled}
          placeholder="G44.2"
          className="max-w-xs"
        />
      </label>
    </div>
  );
}

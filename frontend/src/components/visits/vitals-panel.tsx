"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useVitals } from "@/components/visits/hooks/use-vitals";
import { VitalsForm } from "@/components/visits/vitals-form";
import { VitalsTable } from "@/components/visits/vitals-table";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import type { Visit } from "@/lib/api/types";

export function VitalsPanel({ visit }: { visit: Visit }) {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const { vitals, form, updateField, mutation } = useVitals(visit.id);
  const open = visit.status === "in_progress" || visit.status === "on_hold";

  return (
    <section className="rounded-xl border border-[var(--border)] bg-white">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold">{t("clinical.vitals")}</h2>
      </div>
      <VitalsForm
        form={form}
        updateField={updateField}
        disabled={!open}
        pending={mutation.isPending}
        onSubmit={() =>
          mutation.mutate(undefined, {
            onSuccess: () => toast.success(t("clinical.saved")),
            onError: (error) =>
              toast.error(errorMessage(error)),
          })
        }
      />
      <VitalsTable vitals={vitals} />
    </section>
  );
}

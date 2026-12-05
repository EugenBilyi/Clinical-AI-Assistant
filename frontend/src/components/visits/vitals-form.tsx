import { useTranslations } from "next-intl";

import { useVitals } from "@/components/visits/hooks/use-vitals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function VitalsForm({
  form,
  updateField,
  pending,
  disabled,
  onSubmit,
}: {
  form: ReturnType<typeof useVitals>["form"];
  updateField: ReturnType<typeof useVitals>["updateField"];
  pending: boolean;
  disabled: boolean;
  onSubmit: () => void;
}) {
  const t = useTranslations();
  const fields = [
    ["systolic_blood_pressure", t("clinical.systolic")],
    ["diastolic_blood_pressure", t("clinical.diastolic")],
    ["pulse", t("clinical.pulse")],
    ["height_cm", t("clinical.height")],
    ["weight_kg", t("clinical.weight")],
  ] as const;
  return (
    <div className="space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {fields.map(([field, label]) => (
          <label key={field} className="space-y-2">
            <span className="text-xs font-semibold text-slate-600">{label}</span>
            <Input
              type="number"
              value={form[field]}
              onChange={(event) => updateField(field, event.target.value)}
              disabled={disabled}
            />
          </label>
        ))}
      </div>
      <div className="flex justify-end">
        <Button disabled={disabled || pending} onClick={onSubmit}>
          {t("clinical.addMeasurement")}
        </Button>
      </div>
    </div>
  );
}

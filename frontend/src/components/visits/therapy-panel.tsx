"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { DialogActions, ProfileSection } from "@/components/visits/allergy-panel";
import type { ClinicalProfile } from "@/components/visits/hooks/use-clinical-profile";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function TherapyPanel({
  therapies,
  onAdd,
  isPending,
}: {
  therapies: ClinicalProfile["therapies"];
  onAdd: (payload: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    medication_name: "",
    dosage: "",
    administration_route: "",
    frequency: "",
    start_date: "",
  });
  const submit = () => {
    onAdd(form);
    setOpen(false);
  };

  return (
    <>
      <ProfileSection
        title={t("clinical.therapy")}
        action={
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            {t("clinical.addTherapy")}
          </Button>
        }
      >
        {therapies.map((item) => (
          <div key={item.id} className="px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">
                {item.medication_name}
              </p>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                {t(`clinical.therapyStatus.${item.status}`)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {[item.dosage, item.administration_route, item.frequency]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        ))}
      </ProfileSection>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("clinical.addTherapy")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["medication_name", t("clinical.medication")],
            ["dosage", t("clinical.dosage")],
            ["administration_route", t("clinical.route")],
            ["frequency", t("clinical.frequency")],
          ].map(([field, label]) => (
            <Input
              key={field}
              placeholder={label}
              value={form[field as keyof typeof form]}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  [field]: event.target.value,
                }))
              }
            />
          ))}
          <Input
            type="date"
            value={form.start_date}
            onChange={(event) =>
              setForm((value) => ({
                ...value,
                start_date: event.target.value,
              }))
            }
          />
        </div>
        <DialogActions
          onCancel={() => setOpen(false)}
          onSave={submit}
          disabled={!form.medication_name || isPending}
        />
      </Dialog>
    </>
  );
}

"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { ClinicalProfile } from "@/components/visits/hooks/use-clinical-profile";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form/form-field";

export function AllergyPanel({
  profile,
  onAdd,
  isPending,
}: {
  profile: ClinicalProfile["allergy_profile"];
  onAdd: (payload: Record<string, unknown>) => Promise<boolean>;
  isPending: boolean;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    allergen: "",
    reaction: "",
    duration_years: "",
    starts_at_or_changed_at: "",
  });
  const close = () => {
    setOpen(false);
    setForm({ allergen: "", reaction: "", duration_years: "", starts_at_or_changed_at: "" });
  };
  const submit = async () => {
    const saved = await onAdd({
      ...form,
      duration_years: form.duration_years
        ? Number(form.duration_years)
        : null,
    });
    if (saved) close();
  };

  return (
    <>
      <ProfileSection
        title={t("clinical.allergies")}
        subtitle={t(`clinical.allergyStatus.${profile.status}`)}
        action={
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            {t("clinical.addAllergy")}
          </Button>
        }
      >
        {profile.allergies.map((item) => (
          <div key={item.id} className="px-5 py-4">
            <p className="text-sm font-semibold text-slate-900">
              {item.allergen}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {item.reaction}
              {item.duration_years !== null
                ? ` · ${item.duration_years} ${t("clinical.years")}`
                : ""}
            </p>
          </div>
        ))}
      </ProfileSection>
      <Dialog
        open={open}
        onClose={close}
        title={t("clinical.addAllergy")}
      >
        <div className="space-y-4">
          <FormField required label={t("clinical.allergen")}>
            <Input
              value={form.allergen}
              onChange={(event) =>
                setForm((value) => ({ ...value, allergen: event.target.value }))
              }
            />
          </FormField>
          <FormField required label={t("clinical.reaction")}>
            <Input
              value={form.reaction}
              onChange={(event) =>
                setForm((value) => ({ ...value, reaction: event.target.value }))
              }
            />
          </FormField>
          <FormField label={t("clinical.durationYears")}>
            <Input
              type="number"
              value={form.duration_years}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  duration_years: event.target.value,
                }))
              }
            />
          </FormField>
          <FormField required label={t("clinical.startDate")}>
            <Input
              type="date"
              value={form.starts_at_or_changed_at}
              onChange={(event) =>
                setForm((value) => ({
                  ...value,
                  starts_at_or_changed_at: event.target.value,
                }))
              }
            />
          </FormField>
        </div>
        <DialogActions
          onCancel={close}
          onSave={submit}
          disabled={
            !form.allergen ||
            !form.reaction ||
            !form.starts_at_or_changed_at ||
            isPending
          }
        />
      </Dialog>
    </>
  );
}

export function ProfileSection({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="divide-y divide-slate-100">
        {children}
        {!children ||
          (Array.isArray(children) && children.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              {t("common.noResults")}
            </p>
          ))}
      </div>
    </section>
  );
}

export function DialogActions({
  onCancel,
  onSave,
  disabled,
}: {
  onCancel: () => void;
  onSave: () => void;
  disabled: boolean;
}) {
  const t = useTranslations();
  return (
    <div className="mt-5 flex justify-end gap-2">
      <Button variant="secondary" onClick={onCancel}>
        {t("common.cancel")}
      </Button>
      <Button disabled={disabled} onClick={onSave}>
        {t("common.save")}
      </Button>
    </div>
  );
}

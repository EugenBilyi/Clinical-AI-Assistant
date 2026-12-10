"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  AddressSection,
  ContactSection,
  EmergencyContactSection,
  IdentitySection,
  InsuranceSection,
} from "@/components/patients/form-sections";
import { usePatientForm } from "@/components/patients/hooks/use-patient-form";
import { Button } from "@/components/ui/button";
import type { PatientDetail } from "@/lib/api/types";

export function PatientForm({ patient }: { patient?: PatientDetail }) {
  const t = useTranslations();
  const form = usePatientForm(patient);

  return (
    <form className="space-y-6 pb-20" onSubmit={form.submit}>
      {form.serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {form.serverError}
        </div>
      )}
      <IdentitySection form={form} />
      <ContactSection form={form} />
      <InsuranceSection form={form} />
      <AddressSection form={form} />
      <EmergencyContactSection form={form} />

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-6xl justify-end gap-2">
          <Button variant="secondary" onClick={form.cancel}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting || !form.formState.isValid}>
            {form.formState.isSubmitting && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            {t("common.save")}
          </Button>
        </div>
      </div>
    </form>
  );
}

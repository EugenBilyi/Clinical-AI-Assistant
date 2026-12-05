"use client";

import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api, apiMutation, ApiError } from "@/lib/api/client";
import type { Patient, Visit } from "@/lib/api/types";

export function NewVisitForm() {
  const t = useTranslations();
  const router = useRouter();
  const [patientId, setPatientId] = useState("");
  const [saving, setSaving] = useState(false);
  const patients = useQuery({
    queryKey: ["patients-for-visit"],
    queryFn: () => api<Patient[]>("/api/patients?limit=200"),
  });

  async function submit() {
    setSaving(true);
    try {
      const visit = await apiMutation<Visit>("/api/visits", "POST", {
        patient_id: patientId,
      });
      router.replace(`/visits/${visit.id}`);
    } catch (error) {
      toast.error(t(`errors.${(error as ApiError).code}`));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl rounded-xl border border-[var(--border)] bg-white p-6">
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-slate-700">
          {t("patients.title")}
        </span>
        <select
          className="form-select"
          value={patientId}
          onChange={(event) => setPatientId(event.target.value)}
        >
          <option value="">—</option>
          {patients.data?.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.first_name} {patient.last_name} ·{" "}
              {patient.active_identifier}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-6 flex justify-end">
        <Button disabled={!patientId || saving} onClick={submit}>
          {saving && <LoaderCircle className="size-4 animate-spin" />}
          {t("visits.start")}
        </Button>
      </div>
    </div>
  );
}

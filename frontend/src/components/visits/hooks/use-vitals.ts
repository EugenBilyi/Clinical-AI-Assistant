"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api, apiMutation } from "@/lib/api/client";

export type VitalSign = {
  id: string;
  systolic_blood_pressure: number | null;
  diastolic_blood_pressure: number | null;
  pulse: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  measured_at: string;
};

const emptyForm = {
  systolic_blood_pressure: "",
  diastolic_blood_pressure: "",
  pulse: "",
  height_cm: "",
  weight_kg: "",
};

export function useVitals(visitId: string) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const query = useQuery({
    queryKey: ["vitals", visitId],
    queryFn: () => api<VitalSign[]>(`/api/visits/${visitId}/vital-signs`),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiMutation(`/api/visits/${visitId}/vital-signs`, "POST", {
        systolic_blood_pressure: numberOrNull(form.systolic_blood_pressure),
        diastolic_blood_pressure: numberOrNull(form.diastolic_blood_pressure),
        pulse: numberOrNull(form.pulse),
        height_cm: numberOrNull(form.height_cm),
        weight_kg: numberOrNull(form.weight_kg),
      }),
    onSuccess: () => {
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ["vitals", visitId] });
    },
  });
  return {
    ...query,
    vitals: query.data ?? [],
    form,
    updateField: (field: keyof typeof form, value: string) =>
      setForm((current) => ({ ...current, [field]: value })),
    mutation,
  };
}

function numberOrNull(value: string) {
  return value === "" ? null : Number(value);
}

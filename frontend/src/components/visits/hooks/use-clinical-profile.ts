"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, apiMutation } from "@/lib/api/client";

export type ClinicalProfile = {
  allergy_profile: {
    status: "no_known_allergies" | "allergies_known" | "unknown";
    allergies: Array<{
      id: string;
      allergen: string;
      reaction: string;
      duration_years: number | null;
    }>;
  };
  therapies: Array<{
    id: string;
    medication_name: string;
    dosage: string | null;
    administration_route: string | null;
    frequency: string | null;
    status: "active" | "completed" | "cancelled";
  }>;
};

export function useClinicalProfile(patientId: string) {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ["clinical-profile", patientId],
    queryFn: () =>
      api<ClinicalProfile>(`/api/patients/${patientId}/clinical-profile`),
  });
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: ["clinical-profile", patientId],
    });
  const addAllergy = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiMutation(`/api/patients/${patientId}/allergies`, "POST", payload),
    onSuccess: invalidate,
  });
  const addTherapy = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiMutation(`/api/patients/${patientId}/therapies`, "POST", payload),
    onSuccess: invalidate,
  });

  return { profileQuery, addAllergy, addTherapy };
}

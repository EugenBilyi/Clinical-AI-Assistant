"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError, api, apiMutation } from "@/lib/api/client";
import type { MedicalRecord } from "@/lib/api/types";

export function useMedicalRecord(visitId: string) {
  const queryClient = useQueryClient();
  const recordQuery = useQuery({
    queryKey: ["medical-record", visitId],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      try {
        return await api<MedicalRecord>(
          `/api/visits/${visitId}/medical-record`,
        );
      } catch (error) {
        if ((error as ApiError).status === 404) return null;
        throw error;
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: ({
      form,
      amendmentReason,
    }: {
      form: Record<string, string>;
      amendmentReason?: string;
    }) =>
      apiMutation<MedicalRecord>(
        `/api/visits/${visitId}/medical-record${amendmentReason ? "/amend" : ""}`,
        amendmentReason ? "POST" : "PUT",
        {
          ...form,
          ...(amendmentReason ? { amendment_reason: amendmentReason } : {}),
        },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["medical-record", visitId],
      }),
  });

  const completeMutation = useMutation({
    mutationFn: async (form: Record<string, string>) => {
      await apiMutation<MedicalRecord>(
        `/api/visits/${visitId}/medical-record`,
        "PUT",
        form,
      );
      return apiMutation<MedicalRecord>(
        `/api/visits/${visitId}/medical-record/complete`,
        "POST",
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["medical-record", visitId],
      }),
  });

  return { recordQuery, saveMutation, completeMutation };
}

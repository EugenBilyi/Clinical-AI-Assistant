"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, apiMutation } from "@/lib/api/client";
import type { Appointment } from "@/lib/api/types";

export type AppointmentHistoryItem = {
  id: string;
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  reason: string | null;
  created_at: string;
};

export function useAppointmentDetail(appointmentId: string) {
  const queryClient = useQueryClient();
  const appointmentQuery = useQuery({
    queryKey: ["appointment", appointmentId],
    queryFn: () => api<Appointment>(`/api/appointments/${appointmentId}`),
  });
  const historyQuery = useQuery({
    queryKey: ["appointment-history", appointmentId],
    queryFn: () =>
      api<AppointmentHistoryItem[]>(
        `/api/appointments/${appointmentId}/history`,
      ),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      status,
      reason,
    }: {
      status: "arrived" | "cancelled" | "no_show";
      reason?: string;
    }) =>
      apiMutation(`/api/appointments/${appointmentId}/status`, "POST", {
        status,
        reason: reason || null,
      }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const rescheduleMutation = useMutation({
    mutationFn: ({
      startAt,
      changeReason,
      visitReason,
    }: {
      startAt: string;
      changeReason: string;
      visitReason?: string;
    }) =>
      apiMutation(`/api/appointments/${appointmentId}`, "PATCH", {
        start_at: new Date(startAt).toISOString(),
        change_reason: changeReason,
        ...(visitReason !== undefined ? { reason: visitReason } : {}),
      }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const visitMutation = useMutation({
    mutationFn: () =>
      apiMutation<{ id: string }>("/api/visits", "POST", {
        appointment_id: appointmentId,
      }),
  });

  return {
    appointmentQuery,
    historyQuery,
    statusMutation,
    rescheduleMutation,
    visitMutation,
  };
}

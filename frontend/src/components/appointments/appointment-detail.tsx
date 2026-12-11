"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AppointmentStatusDialog,
  ConfirmArrivalDialog,
  RescheduleDialog,
} from "@/components/appointments/appointment-dialogs";
import { AppointmentHistory } from "@/components/appointments/appointment-history";
import { AppointmentSummary } from "@/components/appointments/appointment-summary";
import { useAppointmentDetail } from "@/components/appointments/hooks/use-appointment-detail";
import { useSession } from "@/components/providers/session-provider";
import { api } from "@/lib/api/client";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import type { Visit } from "@/lib/api/types";

export function AppointmentDetail({ appointmentId }: { appointmentId: string }) {
  const errorMessage = useApiErrorMessage();
  const router = useRouter();
  const user = useSession();
  const [statusDialog, setStatusDialog] = useState<
    "cancelled" | "no_show" | null
  >(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [arrivalOpen, setArrivalOpen] = useState(false);
  const {
    appointmentQuery,
    historyQuery,
    statusMutation,
    rescheduleMutation,
    visitMutation,
  } = useAppointmentDetail(appointmentId);
  const canStartVisit =
    user.role_code === "doctor" &&
    appointmentQuery.data?.status === "arrived" &&
    appointmentQuery.data.doctor_id === user.id;
  const relatedVisit = useQuery({
    queryKey: ["appointment-visit", appointmentId],
    queryFn: () => api<Visit[]>(`/api/visits?appointment_id=${encodeURIComponent(appointmentId)}&limit=1`),
    enabled: canStartVisit,
  });

  const handleError = (error: unknown) => toast.error(errorMessage(error));

  if (!appointmentQuery.data) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  return (
    <div className="space-y-6">
      <AppointmentSummary
        appointment={appointmentQuery.data}
        currentUserId={user.id}
        isDoctor={user.role_code === "doctor"}
        visitId={relatedVisit.data?.[0]?.id}
        visitLoading={relatedVisit.isFetching || visitMutation.isPending}
        visitError={relatedVisit.isError}
        onRetryVisit={() => void relatedVisit.refetch()}
        onArrived={() => setArrivalOpen(true)}
        onCancel={() => setStatusDialog("cancelled")}
        onNoShow={() => setStatusDialog("no_show")}
        onReschedule={() => setRescheduleOpen(true)}
        onStartVisit={() => {
          if (relatedVisit.data?.[0]) {
            router.push(`/visits/${relatedVisit.data[0].id}`);
            return;
          }
          visitMutation.mutate(undefined, {
            onSuccess: (visit) => router.push(`/visits/${visit.id}`),
            onError: handleError,
          });
        }}
      />
      <AppointmentHistory items={historyQuery.data ?? []} />
      {arrivalOpen && (
        <ConfirmArrivalDialog
          onClose={() => setArrivalOpen(false)}
          pending={statusMutation.isPending}
          onConfirm={() =>
            statusMutation.mutate(
              { status: "arrived" },
              {
                onSuccess: () => setArrivalOpen(false),
                onError: handleError,
              },
            )
          }
        />
      )}
      {statusDialog && <AppointmentStatusDialog
        status={statusDialog}
        onClose={() => setStatusDialog(null)}
        onConfirm={(reason) => {
          if (!statusDialog) return;
          statusMutation.mutate(
            { status: statusDialog, reason },
            {
              onSuccess: () => setStatusDialog(null),
              onError: handleError,
            },
          );
        }}
      />}
      {rescheduleOpen && <RescheduleDialog
        open={rescheduleOpen}
        visitReason={appointmentQuery.data.reason}
        pending={rescheduleMutation.isPending}
        onClose={() => setRescheduleOpen(false)}
        onConfirm={(startAt, changeReason, visitReason) =>
          rescheduleMutation.mutate(
            { startAt, changeReason, visitReason },
            {
              onSuccess: () => setRescheduleOpen(false),
              onError: handleError,
            },
          )
        }
      />}
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";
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
import { ApiError } from "@/lib/api/client";

export function AppointmentDetail({ appointmentId }: { appointmentId: string }) {
  const t = useTranslations();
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

  const handleError = (error: unknown) => {
    const apiError = error as ApiError;
    toast.error(
      apiError.message === "Appointment time must be in the future"
        ? t("appointments.pastDate")
        : t(`errors.${apiError.code}`),
    );
  };

  if (!appointmentQuery.data) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  return (
    <div className="space-y-6">
      <AppointmentSummary
        appointment={appointmentQuery.data}
        currentUserId={user.id}
        onArrived={() => setArrivalOpen(true)}
        onCancel={() => setStatusDialog("cancelled")}
        onNoShow={() => setStatusDialog("no_show")}
        onReschedule={() => setRescheduleOpen(true)}
        onStartVisit={() =>
          visitMutation.mutate(undefined, {
            onSuccess: (visit) => router.push(`/visits/${visit.id}`),
            onError: handleError,
          })
        }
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

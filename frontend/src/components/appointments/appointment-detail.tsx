"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AppointmentStatusDialog,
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
  const {
    appointmentQuery,
    historyQuery,
    statusMutation,
    rescheduleMutation,
    visitMutation,
  } = useAppointmentDetail(appointmentId);

  const handleError = (error: unknown) =>
    toast.error(t(`errors.${(error as ApiError).code}`));

  if (!appointmentQuery.data) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  return (
    <div className="space-y-6">
      <AppointmentSummary
        appointment={appointmentQuery.data}
        currentUserId={user.id}
        onArrived={() =>
          statusMutation.mutate(
            { status: "arrived" },
            { onError: handleError },
          )
        }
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
      <AppointmentStatusDialog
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
      />
      <RescheduleDialog
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onConfirm={(startAt, reason) =>
          rescheduleMutation.mutate(
            { startAt, reason },
            {
              onSuccess: () => setRescheduleOpen(false),
              onError: handleError,
            },
          )
        }
      />
    </div>
  );
}

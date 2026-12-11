import { CalendarClock, Pencil, Play } from "lucide-react";
import { useTranslations } from "next-intl";

import { AppointmentBadge } from "@/components/appointments/appointment-list";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/lib/api/types";

export function AppointmentSummary({
  appointment,
  currentUserId,
  isDoctor,
  visitId,
  visitLoading,
  visitError,
  onRetryVisit,
  onArrived,
  onCancel,
  onNoShow,
  onReschedule,
  onStartVisit,
}: {
  appointment: Appointment;
  currentUserId: string;
  isDoctor: boolean;
  visitId?: string;
  visitLoading: boolean;
  visitError: boolean;
  onRetryVisit: () => void;
  onArrived: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  onReschedule: () => void;
  onStartVisit: () => void;
}) {
  const t = useTranslations();
  const isOpen = ["planned", "arrived"].includes(appointment.status);
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5 md:p-6">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-950">
              {appointment.patient_name}
            </h1>
            <AppointmentBadge status={appointment.status} />
          </div>
          <p className="mt-2 text-sm text-slate-500">{appointment.reason}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
            <span className="inline-flex items-center gap-2">
              <CalendarClock className="size-4 text-slate-400" />
              {new Date(appointment.start_at).toLocaleString()}
            </span>
            <span>{appointment.duration_minutes} min</span>
            <span>{appointment.doctor_name}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {appointment.status === "planned" && (
            <>
              <Button onClick={onArrived}>{t("appointments.markArrived")}</Button>
              <Button variant="secondary" onClick={onReschedule}>
                <Pencil className="size-4" />
                {t("appointments.reschedule")}
              </Button>
            </>
          )}
          {appointment.status === "arrived" &&
            appointment.doctor_id === currentUserId && (
              <div>
                <Button disabled={visitLoading || visitError} onClick={onStartVisit}>
                  <Play className="size-4" />
                  {t(visitId ? "appointments.openVisit" : "appointments.startVisit")}
                </Button>
                {visitError && (
                  <div className="mt-1 text-xs text-red-600">
                    {t("appointments.visitLookupError")}{" "}
                    <button type="button" className="underline" onClick={onRetryVisit}>
                      {t("common.retry")}
                    </button>
                  </div>
                )}
          {appointment.status === "arrived" && isDoctor &&
                appointment.doctor_id !== currentUserId && (
                  <p className="max-w-xs text-sm text-slate-500">
                    {t("appointments.assignedToOtherDoctor", { name: appointment.doctor_name })}
                  </p>
                )}
              </div>
            )}
          {isOpen && (
            <Button variant="danger" onClick={onCancel}>
              {t("appointments.cancel")}
            </Button>
          )}
          {appointment.status === "planned" && (
            <Button variant="secondary" onClick={onNoShow}>
              {t("appointments.noShow")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

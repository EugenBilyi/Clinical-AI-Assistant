import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form/form-field";

export function AppointmentStatusDialog({
  status,
  onClose,
  onConfirm,
}: {
  status: "cancelled" | "no_show" | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations();
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={status !== null}
      onClose={onClose}
      title={t(status === "cancelled" ? "appointments.cancel" : "appointments.noShow")}
    >
      <FormField
        required
        label={t(status === "cancelled" ? "appointments.cancellationReason" : "appointments.noShowReason")}
      >
        <Input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          autoFocus
        />
      </FormField>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="danger"
          disabled={!reason.trim()}
          onClick={() => onConfirm(reason)}
        >
          {t("common.save")}
        </Button>
      </div>
    </Dialog>
  );
}

export function RescheduleDialog({
  open,
  onClose,
  onConfirm,
  visitReason: initialVisitReason,
  pending,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (startAt: string, changeReason: string, visitReason?: string) => void;
  visitReason: string;
  pending: boolean;
}) {
  const t = useTranslations();
  const [startAt, setStartAt] = useState("");
  const [originalVisitReason] = useState(initialVisitReason);
  const [visitReason, setVisitReason] = useState(originalVisitReason);
  const [changeReason, setChangeReason] = useState("");
  const isPast = Boolean(startAt) && new Date(startAt).getTime() <= Date.now();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("appointments.reschedule")}
    >
      <div className="space-y-4">
        <FormField required label={t("appointments.dateTime")} error={isPast ? t("appointments.pastDate") : undefined}>
          <Input
            type="datetime-local"
            aria-invalid={isPast}
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
          />
        </FormField>
        <FormField required label={t("appointments.reason")}>
          <Input
            value={visitReason}
            maxLength={1000}
            onChange={(event) => setVisitReason(event.target.value)}
          />
        </FormField>
        <FormField required label={t("appointments.rescheduleReason")}>
          <Input
            value={changeReason}
            maxLength={1000}
            onChange={(event) => setChangeReason(event.target.value)}
          />
        </FormField>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          disabled={pending || !startAt || isPast || !visitReason.trim() || !changeReason.trim()}
          onClick={() =>
            onConfirm(
              startAt,
              changeReason.trim(),
              visitReason.trim() === originalVisitReason ? undefined : visitReason.trim(),
            )
          }
        >
          {t("common.save")}
        </Button>
      </div>
    </Dialog>
  );
}

export function ConfirmArrivalDialog({
  onClose,
  onConfirm,
  pending,
}: {
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}) {
  const t = useTranslations();
  return (
    <Dialog
      open
      onClose={onClose}
      title={t("appointments.markArrived")}
      description={t("appointments.confirmArrival")}
    >
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button disabled={pending} onClick={onConfirm}>
          {t("appointments.markArrived")}
        </Button>
      </div>
    </Dialog>
  );
}

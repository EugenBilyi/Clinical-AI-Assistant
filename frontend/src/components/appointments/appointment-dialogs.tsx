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
      title={t("appointments.reasonRequired")}
    >
      <FormField required label={t("appointments.reason")}>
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
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (startAt: string, reason: string) => void;
}) {
  const t = useTranslations();
  const [startAt, setStartAt] = useState("");
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("appointments.reschedule")}
    >
      <div className="space-y-4">
        <FormField required label={t("appointments.dateTime")}>
          <Input
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
          />
        </FormField>
        <FormField required label={t("appointments.reason")}>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} />
        </FormField>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          disabled={!startAt || !reason.trim()}
          onClick={() => onConfirm(startAt, reason)}
        >
          {t("common.save")}
        </Button>
      </div>
    </Dialog>
  );
}

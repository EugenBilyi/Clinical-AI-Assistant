import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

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
      <Input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder={t("appointments.reason")}
        autoFocus
      />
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
        <div>
          <label className="mb-2 block text-sm font-semibold">
            {t("appointments.dateTime")}
          </label>
          <Input
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-semibold">
            {t("appointments.reason")}
          </label>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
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

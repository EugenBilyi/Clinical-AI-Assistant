import { useTranslations } from "next-intl";
import { useState } from "react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/form/form-field";

export function AmendmentDialog({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations();
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (!open) setReason("");
  }, [open]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("clinical.amend")}
      description={t("clinical.amendHint")}
    >
      <FormField required label={t("clinical.amendReason")}>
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
          disabled={!reason.trim()}
          onClick={() => onConfirm(reason)}
        >
          {t("clinical.continueAmend")}
        </Button>
      </div>
    </Dialog>
  );
}

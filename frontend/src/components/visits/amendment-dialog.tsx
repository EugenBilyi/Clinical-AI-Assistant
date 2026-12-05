import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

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
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("clinical.amend")}
      description={t("clinical.amendHint")}
    >
      <label className="block space-y-2">
        <span className="text-sm font-semibold">{t("clinical.amendReason")}</span>
        <Input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          autoFocus
        />
      </label>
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

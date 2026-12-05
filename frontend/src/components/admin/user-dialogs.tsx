import { useTranslations } from "next-intl";
import type { Dispatch, SetStateAction } from "react";

import type { CreateUserValues } from "@/components/admin/hooks/use-users";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { RoleCode } from "@/lib/api/types";

export function CreateUserDialog({
  open,
  onClose,
  form,
  setForm,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  form: CreateUserValues;
  setForm: Dispatch<SetStateAction<CreateUserValues>>;
  pending: boolean;
  onSubmit: () => void;
}) {
  const t = useTranslations();
  return (
    <Dialog open={open} onClose={onClose} title={t("admin.newUser")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          placeholder={t("patientForm.firstName")}
          value={form.first_name}
          onChange={(event) =>
            setForm((value) => ({ ...value, first_name: event.target.value }))
          }
        />
        <Input
          placeholder={t("patientForm.lastName")}
          value={form.last_name}
          onChange={(event) =>
            setForm((value) => ({ ...value, last_name: event.target.value }))
          }
        />
        <Input
          className="sm:col-span-2"
          type="email"
          placeholder={t("auth.email")}
          value={form.email}
          onChange={(event) =>
            setForm((value) => ({ ...value, email: event.target.value }))
          }
        />
        <select
          className="form-select"
          value={form.role_code}
          onChange={(event) =>
            setForm((value) => ({
              ...value,
              role_code: event.target.value as RoleCode,
            }))
          }
        >
          <option value="registrar">{t("nav.role.registrar")}</option>
          <option value="doctor">{t("nav.role.doctor")}</option>
          <option value="administrator">{t("nav.role.administrator")}</option>
        </select>
        <Input
          type="password"
          placeholder={t("admin.temporaryPassword")}
          value={form.temporary_password}
          onChange={(event) =>
            setForm((value) => ({
              ...value,
              temporary_password: event.target.value,
            }))
          }
        />
      </div>
      <DialogActions onCancel={onClose} onSave={onSubmit} disabled={pending} />
    </Dialog>
  );
}

export function ResetPasswordDialog({
  open,
  onClose,
  password,
  setPassword,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  password: string;
  setPassword: (value: string) => void;
  onSubmit: () => void;
}) {
  const t = useTranslations();
  return (
    <Dialog open={open} onClose={onClose} title={t("admin.resetPassword")}>
      <Input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder={t("admin.temporaryPassword")}
      />
      <DialogActions
        onCancel={onClose}
        onSave={onSubmit}
        disabled={password.length < 8}
      />
    </Dialog>
  );
}

function DialogActions({
  onCancel,
  onSave,
  disabled,
}: {
  onCancel: () => void;
  onSave: () => void;
  disabled: boolean;
}) {
  const t = useTranslations();
  return (
    <div className="mt-5 flex justify-end gap-2">
      <Button variant="secondary" onClick={onCancel}>
        {t("common.cancel")}
      </Button>
      <Button disabled={disabled} onClick={onSave}>
        {t("common.save")}
      </Button>
    </div>
  );
}

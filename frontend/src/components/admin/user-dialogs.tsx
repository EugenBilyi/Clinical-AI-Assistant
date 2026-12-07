import { useTranslations } from "next-intl";
import type { Dispatch, SetStateAction } from "react";

import type { CreateUserValues } from "@/components/admin/hooks/use-users";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormField } from "@/components/form/form-field";
import { Select } from "@/components/ui/select";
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
        <FormField required label={t("patientForm.firstName")}>
          <Input
            value={form.first_name}
            onChange={(event) =>
              setForm((value) => ({ ...value, first_name: event.target.value }))
            }
          />
        </FormField>
        <FormField required label={t("patientForm.lastName")}>
          <Input
            value={form.last_name}
            onChange={(event) =>
              setForm((value) => ({ ...value, last_name: event.target.value }))
            }
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField required label={t("auth.email")}>
            <Input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((value) => ({ ...value, email: event.target.value }))
              }
            />
          </FormField>
        </div>
        <FormField required label={t("profile.role")}>
          <Select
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
          </Select>
        </FormField>
        <FormField required label={t("admin.temporaryPassword")}>
          <PasswordInput
            value={form.temporary_password}
            onChange={(event) =>
              setForm((value) => ({
                ...value,
                temporary_password: event.target.value,
              }))
            }
          />
        </FormField>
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
      <FormField required label={t("admin.temporaryPassword")}>
        <PasswordInput
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </FormField>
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

"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import {
  CreateUserDialog,
  ResetPasswordDialog,
} from "@/components/admin/user-dialogs";
import { UserTable } from "@/components/admin/user-table";
import { useUsers } from "@/components/admin/hooks/use-users";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";

export function UsersView() {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const currentUser = useSession();
  const users = useUsers();
  const [createOpen, setCreateOpen] = useState(false);
  const [resetId, setResetId] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const handleError = (error: Error) =>
    toast.error(errorMessage(error));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {["all", "registrar", "doctor", "administrator"].map((item) => (
            <button
              key={item}
              onClick={() => users.setRole(item)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold ${
                users.role === item
                  ? "bg-slate-900 text-white"
                  : "border border-[var(--border)] bg-white text-slate-600"
              }`}
            >
              {item === "all" ? t("common.all") : t(`nav.role.${item}`)}
            </button>
          ))}
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          {t("admin.newUser")}
        </Button>
      </div>
      <UserTable
        users={users.users}
        currentUserId={currentUser.id}
        onReset={setResetId}
        onDeactivate={(userId) =>
          users.deactivateMutation.mutate(userId, { onError: handleError })
        }
      />
      <CreateUserDialog
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          users.resetForm();
        }}
        form={users.form}
        setForm={users.setForm}
        pending={users.createMutation.isPending}
        onSubmit={() =>
          users.createMutation.mutate(undefined, {
            onSuccess: () => {
              setCreateOpen(false);
              users.resetForm();
            },
            onError: handleError,
          })
        }
      />
      <ResetPasswordDialog
        open={resetId !== null}
        onClose={() => {
          setResetId(null);
          setTemporaryPassword("");
        }}
        password={temporaryPassword}
        setPassword={setTemporaryPassword}
        onSubmit={() => {
          if (!resetId) return;
          users.resetMutation.mutate(
            { userId: resetId, password: temporaryPassword },
            {
              onSuccess: () => {
                setResetId(null);
                setTemporaryPassword("");
              },
              onError: handleError,
            },
          );
        }}
      />
    </div>
  );
}

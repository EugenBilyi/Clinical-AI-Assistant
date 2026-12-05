import { KeyRound, ShieldOff, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/api/types";

export function UserTable({
  users,
  currentUserId,
  onReset,
  onDeactivate,
}: {
  users: User[];
  currentUserId: string;
  onReset: (userId: string) => void;
  onDeactivate: (userId: string) => void;
}) {
  const t = useTranslations();
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white">
      <table className="w-full text-left">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-5 py-3">{t("admin.user")}</th>
            <th className="px-5 py-3">{t("profile.role")}</th>
            <th className="px-5 py-3">{t("admin.status")}</th>
            <th className="px-5 py-3 text-right">{t("admin.actions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-slate-100">
                    <UserRound className="size-4 text-slate-500" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {user.display_name ?? `${user.first_name} ${user.last_name}`}
                    </p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-4">
                <Badge variant="accent">{t(`nav.role.${user.role_code}`)}</Badge>
              </td>
              <td className="px-5 py-4">
                <Badge variant={user.is_active ? "success" : "neutral"}>
                  {user.is_active ? t("admin.active") : t("admin.inactive")}
                </Badge>
              </td>
              <td className="px-5 py-4">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title={t("admin.resetPassword")}
                    onClick={() => onReset(user.id)}
                  >
                    <KeyRound className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={t("admin.deactivate")}
                    disabled={!user.is_active || user.id === currentUserId}
                    onClick={() => onDeactivate(user.id)}
                  >
                    <ShieldOff className="size-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

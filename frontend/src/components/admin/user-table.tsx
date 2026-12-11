import { KeyRound, ShieldOff, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { sortUsers, type UserSortColumn, type UserSortOrder } from "@/components/admin/sort-users";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableTableHeader } from "@/components/ui/sortable-table-header";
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
  onDeactivate: (user: User) => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [sortBy, setSortBy] = useState<UserSortColumn | null>(null);
  const [sortOrder, setSortOrder] = useState<UserSortOrder>("asc");
  const sortedUsers = useMemo(() => sortUsers(
    users,
    sortBy,
    sortOrder,
    new Intl.Collator(locale, { sensitivity: "base", numeric: true }),
    {
      registrar: t("nav.role.registrar"),
      doctor: t("nav.role.doctor"),
      administrator: t("nav.role.administrator"),
    },
  ), [users, sortBy, sortOrder, locale, t]);

  function sort(column: UserSortColumn) {
    if (sortBy === column) {
      setSortOrder((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-white">
      <table className="w-full text-left">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr className="[&>th:first-child]:rounded-tl-xl [&>th:last-child]:rounded-tr-xl">
            <SortableTableHeader column="name" sortBy={sortBy} sortOrder={sortOrder} onSort={sort}>
              {t("admin.user")}
            </SortableTableHeader>
            <SortableTableHeader column="role" sortBy={sortBy} sortOrder={sortOrder} onSort={sort}>
              {t("profile.role")}
            </SortableTableHeader>
            <SortableTableHeader column="status" sortBy={sortBy} sortOrder={sortOrder} onSort={sort}>
              {t("admin.status")}
            </SortableTableHeader>
            <th className="px-5 py-3 text-right">{t("admin.actions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sortedUsers.map((user) => (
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
                  <span className="group relative inline-flex hover:z-30 focus-within:z-30">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.resetPassword")}
                      onClick={() => onReset(user.id)}
                    >
                      <KeyRound className="size-4" />
                    </Button>
                    <span aria-hidden="true" className="pointer-events-none invisible absolute bottom-full right-0 z-30 mb-1 whitespace-nowrap rounded bg-slate-800 px-2 py-1 text-xs text-white group-hover:visible group-focus-within:visible">
                      {t("admin.resetPassword")}
                    </span>
                  </span>
                  <span className="group relative inline-flex hover:z-30 focus-within:z-30">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.deactivate")}
                      disabled={!user.is_active || user.id === currentUserId}
                      onClick={() => onDeactivate(user)}
                    >
                      <ShieldOff className="size-4" />
                    </Button>
                    <span aria-hidden="true" className="pointer-events-none invisible absolute bottom-full right-0 z-30 mb-1 whitespace-nowrap rounded bg-slate-800 px-2 py-1 text-xs text-white group-hover:visible group-focus-within:visible">
                      {t("admin.deactivate")}
                    </span>
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

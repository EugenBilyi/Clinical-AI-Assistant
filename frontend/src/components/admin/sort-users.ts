import type { RoleCode, User } from "@/lib/api/types";

export type UserSortColumn = "name" | "role" | "status";
export type UserSortOrder = "asc" | "desc";

export function sortUsers(
  users: User[],
  column: UserSortColumn | null,
  order: UserSortOrder,
  collator: Intl.Collator,
  roleLabels: Record<RoleCode, string>,
): User[] {
  const name = (user: User) =>
    user.display_name ?? `${user.first_name} ${user.last_name}`;
  const value = (user: User) => {
    if (column === "role") return roleLabels[user.role_code];
    return name(user);
  };
  const direction = order === "asc" ? 1 : -1;
  return [...users].sort((a, b) => {
    const activeFirst = Number(b.is_active) - Number(a.is_active);
    if (column === "status") {
      return direction * activeFirst ||
        collator.compare(name(a), name(b)) ||
        collator.compare(a.email, b.email);
    }
    if (activeFirst || !column) return activeFirst;
    return direction * collator.compare(value(a), value(b)) ||
      collator.compare(name(a), name(b)) ||
      collator.compare(a.email, b.email);
  });
}

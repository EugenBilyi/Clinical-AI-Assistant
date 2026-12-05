import { redirect } from "next/navigation";

import type { RoleCode } from "@/lib/api/types";
import { homeForRole } from "@/lib/rbac";
import { requireSession } from "@/lib/server/session";

export async function requireRole(...roles: RoleCode[]) {
  const user = await requireSession();
  if (!roles.includes(user.role_code)) redirect(homeForRole(user.role_code));
  return user;
}

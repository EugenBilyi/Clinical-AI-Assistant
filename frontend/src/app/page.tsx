import { redirect } from "next/navigation";

import { homeForRole } from "@/lib/rbac";
import { requireSession } from "@/lib/server/session";

export default async function HomePage() {
  const user = await requireSession();
  redirect(homeForRole(user.role_code));
}

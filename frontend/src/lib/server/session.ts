import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { User } from "@/lib/api/types";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";

export async function requireSession(): Promise<User> {
  const cookieStore = await cookies();
  const token = cookieStore.get("nis_session")?.value;
  if (!token) redirect("/login");

  const response = await fetch(`${backendUrl}/api/auth/me`, {
    headers: { Cookie: `nis_session=${token}` },
    cache: "no-store",
  });

  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Unable to load authenticated session");
  return response.json() as Promise<User>;
}

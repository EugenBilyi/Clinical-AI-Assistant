import {
  CalendarDays,
  Hospital,
  LayoutDashboard,
  NotebookTabs,
  ShieldCheck,
  Stethoscope,
  UserRoundPlus,
  Users,
} from "lucide-react";

import type { RoleCode } from "@/lib/api/types";

export type NavItem = {
  href: string;
  labelKey: string;
  icon: typeof Hospital;
};

const navigation: Record<RoleCode, NavItem[]> = {
  registrar: [
    { href: "/reception", labelKey: "reception", icon: LayoutDashboard },
    { href: "/patients", labelKey: "patients", icon: Users },
    { href: "/patients/new", labelKey: "newPatient", icon: UserRoundPlus },
    { href: "/appointments", labelKey: "appointments", icon: CalendarDays },
  ],
  doctor: [
    { href: "/workspace", labelKey: "workspace", icon: LayoutDashboard },
    { href: "/patients", labelKey: "patients", icon: Users },
    { href: "/appointments", labelKey: "appointments", icon: CalendarDays },
    { href: "/visits", labelKey: "visits", icon: Stethoscope },
  ],
  administrator: [
    { href: "/admin", labelKey: "overview", icon: LayoutDashboard },
    { href: "/admin/users", labelKey: "users", icon: Users },
    { href: "/admin/audit", labelKey: "audit", icon: ShieldCheck },
  ],
};

export function navForRole(role: RoleCode) {
  return navigation[role];
}

export function homeForRole(role: RoleCode) {
  if (role === "registrar") return "/reception";
  if (role === "doctor") return "/workspace";
  return "/admin";
}

export const sectionIcons = {
  patients: Users,
  appointments: CalendarDays,
  visits: Stethoscope,
  records: NotebookTabs,
  system: Hospital,
};

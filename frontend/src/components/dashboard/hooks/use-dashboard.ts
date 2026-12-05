"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { Appointment, Patient, RoleCode, User, Visit } from "@/lib/api/types";

export type DashboardData = {
  patients?: Patient[];
  appointments?: Appointment[];
  visits?: Visit[];
  users?: User[];
};

export function useDashboard(role: RoleCode) {
  return useQuery({
    queryKey: ["dashboard", role],
    queryFn: async (): Promise<DashboardData> => {
      if (role === "administrator") {
        return { users: await api<User[]>("/api/users?active_only=true&limit=200") };
      }
      const [patients, appointments, visits] = await Promise.all([
        api<Patient[]>("/api/patients?limit=200"),
        api<Appointment[]>("/api/appointments?limit=100"),
        role === "doctor"
          ? api<Visit[]>("/api/visits?limit=100")
          : Promise.resolve([]),
      ]);
      return { patients, appointments, visits };
    },
  });
}

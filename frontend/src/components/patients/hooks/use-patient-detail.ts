"use client";

import { useQuery } from "@tanstack/react-query";

import { useSession } from "@/components/providers/session-provider";
import { api } from "@/lib/api/client";
import type {
  Appointment,
  PatientDetail as PatientDetailType,
} from "@/lib/api/types";

export type ClinicalProfile = {
  allergy_profile: {
    status: "no_known_allergies" | "allergies_known" | "unknown";
    allergies: Array<{
      id: string;
      allergen: string;
      reaction: string;
    }>;
  };
  therapies: Array<{
    id: string;
    medication_name: string;
    dosage: string | null;
    frequency: string | null;
    status: string;
  }>;
};

export function usePatientDetail(patientId: string) {
  const user = useSession();
  const patientQuery = useQuery({
    queryKey: ["patient", patientId],
    queryFn: () => api<PatientDetailType>(`/api/patients/${patientId}`),
  });
  const appointmentsQuery = useQuery({
    queryKey: ["patient-appointments", patientId],
    queryFn: () =>
      api<Appointment[]>(`/api/appointments?patient_id=${patientId}&limit=100`),
  });
  const clinicalQuery = useQuery({
    queryKey: ["patient-clinical-profile", patientId],
    queryFn: () =>
      api<ClinicalProfile>(`/api/patients/${patientId}/clinical-profile`),
    enabled: user.role_code === "doctor",
  });

  return { patientQuery, appointmentsQuery, clinicalQuery, user };
}

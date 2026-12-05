"use client";

import { usePatientDetail } from "@/components/patients/hooks/use-patient-detail";
import { PatientAppointments } from "@/components/patients/patient-appointments";
import { PatientBanner } from "@/components/patients/patient-banner";
import { PatientOverviewCard } from "@/components/patients/patient-overview-card";
import { PatientSideCards } from "@/components/patients/patient-side-cards";

export function PatientDetailView({ patientId }: { patientId: string }) {
  const { patientQuery, appointmentsQuery, clinicalQuery, user } =
    usePatientDetail(patientId);
  const patient = patientQuery.data;

  if (patientQuery.isLoading || !patient) {
    return <PatientDetailSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PatientBanner
        patient={patient}
        role={user.role_code}
        clinicalProfile={clinicalQuery.data}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <PatientOverviewCard patient={patient} />
          <PatientAppointments
            patientId={patient.id}
            appointments={appointmentsQuery.data ?? []}
            isLoading={appointmentsQuery.isLoading}
          />
        </div>
        <PatientSideCards
          patient={patient}
          clinicalProfile={clinicalQuery.data}
        />
      </div>
    </div>
  );
}

function PatientDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-36 animate-pulse rounded-xl bg-white" />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="h-80 animate-pulse rounded-xl bg-white" />
        <div className="h-80 animate-pulse rounded-xl bg-white" />
      </div>
    </div>
  );
}

"use client";

import { toast } from "sonner";

import { AllergyPanel } from "@/components/visits/allergy-panel";
import { useClinicalProfile } from "@/components/visits/hooks/use-clinical-profile";
import { TherapyPanel } from "@/components/visits/therapy-panel";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";

export function ClinicalProfilePanel({ patientId }: { patientId: string }) {
  const errorMessage = useApiErrorMessage();
  const { profileQuery, addAllergy, addTherapy } =
    useClinicalProfile(patientId);
  const profile = profileQuery.data;
  if (!profile) {
    return <div className="h-72 animate-pulse rounded-xl bg-white" />;
  }
  const onError = (error: unknown) => toast.error(errorMessage(error));

  return (
    <div className="space-y-6">
      <AllergyPanel
        profile={profile.allergy_profile}
        isPending={addAllergy.isPending}
        onAdd={async (payload) => {
          try {
            await addAllergy.mutateAsync(payload);
            return true;
          } catch (error) {
            onError(error);
            return false;
          }
        }}
      />
      <TherapyPanel
        therapies={profile.therapies}
        isPending={addTherapy.isPending}
        onAdd={async (payload) => {
          try {
            await addTherapy.mutateAsync(payload);
            return true;
          } catch (error) {
            onError(error);
            return false;
          }
        }}
      />
    </div>
  );
}

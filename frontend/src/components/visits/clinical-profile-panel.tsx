"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { AllergyPanel } from "@/components/visits/allergy-panel";
import { useClinicalProfile } from "@/components/visits/hooks/use-clinical-profile";
import { TherapyPanel } from "@/components/visits/therapy-panel";
import type { ApiError } from "@/lib/api/client";

export function ClinicalProfilePanel({ patientId }: { patientId: string }) {
  const t = useTranslations();
  const { profileQuery, addAllergy, addTherapy } =
    useClinicalProfile(patientId);
  const profile = profileQuery.data;
  if (!profile) {
    return <div className="h-72 animate-pulse rounded-xl bg-white" />;
  }
  const onError = (error: Error) =>
    toast.error(t(`errors.${(error as ApiError).code}`));

  return (
    <div className="space-y-6">
      <AllergyPanel
        profile={profile.allergy_profile}
        isPending={addAllergy.isPending}
        onAdd={(payload) => addAllergy.mutate(payload, { onError })}
      />
      <TherapyPanel
        therapies={profile.therapies}
        isPending={addTherapy.isPending}
        onAdd={(payload) => addTherapy.mutate(payload, { onError })}
      />
    </div>
  );
}

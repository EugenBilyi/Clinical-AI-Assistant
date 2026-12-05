import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";

import type { ClinicalProfile } from "@/components/patients/hooks/use-patient-detail";
import type { PatientDetail } from "@/lib/api/types";

export function PatientSideCards({
  patient,
  clinicalProfile,
}: {
  patient: PatientDetail;
  clinicalProfile?: ClinicalProfile;
}) {
  return (
    <div className="space-y-6">
      <AddressCard patient={patient} />
      <EmergencyContactsCard patient={patient} />
      {clinicalProfile && <ClinicalProfileCard profile={clinicalProfile} />}
    </div>
  );
}

function AddressCard({ patient }: { patient: PatientDetail }) {
  const t = useTranslations();
  const address = patient.address;
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5">
      <div className="flex items-center gap-2">
        <MapPin className="size-4 text-slate-400" />
        <h2 className="font-semibold">{t("patientForm.address")}</h2>
      </div>
      {address ? (
        <address className="mt-4 text-sm not-italic leading-6 text-slate-600">
          {address.street} {address.house_number}
          {address.apartment ? `/${address.apartment}` : ""}
          <br />
          {address.postal_code} {address.city}
          <br />
          {address.country_code}
        </address>
      ) : (
        <p className="mt-4 text-sm text-slate-400">{t("common.noResults")}</p>
      )}
    </section>
  );
}

function EmergencyContactsCard({ patient }: { patient: PatientDetail }) {
  const t = useTranslations();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5">
      <h2 className="font-semibold">{t("patientForm.emergencyContact")}</h2>
      <div className="mt-4 space-y-4">
        {patient.emergency_contacts.map((contact) => (
          <div key={contact.id} className="rounded-lg bg-slate-50 p-3">
            <p className="text-sm font-semibold text-slate-900">
              {contact.first_name} {contact.last_name}
            </p>
            <p className="mt-1 text-xs text-slate-500">{contact.relationship}</p>
            <p className="mt-2 text-sm text-slate-700">{contact.phone_e164}</p>
          </div>
        ))}
        {!patient.emergency_contacts.length && (
          <p className="text-sm text-slate-400">{t("common.noResults")}</p>
        )}
      </div>
    </section>
  );
}

function ClinicalProfileCard({ profile }: { profile: ClinicalProfile }) {
  const t = useTranslations();
  return (
    <section className="rounded-xl border border-[var(--border)] bg-white p-5">
      <h2 className="font-semibold">{t("patientDetail.clinical")}</h2>
      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t("patientDetail.therapies")}
        </p>
        <div className="mt-2 space-y-2">
          {profile.therapies.map((therapy) => (
            <div
              key={therapy.id}
              className="rounded-lg border border-slate-100 p-3"
            >
              <p className="text-sm font-semibold">{therapy.medication_name}</p>
              <p className="mt-1 text-xs text-slate-500">
                {[therapy.dosage, therapy.frequency].filter(Boolean).join(" · ")}
              </p>
            </div>
          ))}
          {!profile.therapies.length && (
            <p className="text-sm text-slate-400">{t("common.noResults")}</p>
          )}
        </div>
      </div>
    </section>
  );
}

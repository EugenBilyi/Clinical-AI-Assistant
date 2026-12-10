"use client";

import { useTranslations } from "next-intl";
import type { UseFormReturn } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { FormSection } from "@/components/form/form-section";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { PatientFormValues } from "@/components/patients/hooks/use-patient-form";

type FormProps = {
  form: UseFormReturn<PatientFormValues>;
};

export function IdentitySection({ form }: FormProps) {
  const t = useTranslations();
  const { register, formState } = form;
  return (
    <FormSection
      title={t("patientForm.identity")}
      description={t("patientForm.identityHint")}
    >
      <FormField required label={t("patientForm.firstName")} error={formState.errors.first_name?.message}>
        <Input autoFocus {...register("first_name")} />
      </FormField>
      <FormField required label={t("patientForm.lastName")} error={formState.errors.last_name?.message}>
        <Input {...register("last_name")} />
      </FormField>
      <FormField required label={t("patients.dateOfBirth")} error={formState.errors.date_of_birth?.message}>
        <Input type="date" {...register("date_of_birth")} />
      </FormField>
      <FormField required label={t("patientForm.gender")} error={formState.errors.gender?.message}>
        <Select {...register("gender")}>
          <option value="" disabled>—</option>
          {(["female", "male", "other"] as const).map((value) => (
            <option key={value} value={value}>
              {t(`patientForm.genderOptions.${value}`)}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label={t("patientForm.rodneNumber")} error={formState.errors.rodne_number?.message}>
        <Input placeholder="900512/4824" {...register("rodne_number")} />
        <p className="mt-1.5 text-xs text-slate-500">
          {t("patientForm.identifierHint")}
        </p>
      </FormField>
      <FormField label={t("patientForm.citizenship")} error={formState.errors.citizenship_country_code?.message}>
        <Input maxLength={2} placeholder="SK" {...register("citizenship_country_code")} />
      </FormField>
    </FormSection>
  );
}

export function ContactSection({ form }: FormProps) {
  const t = useTranslations();
  const { register, formState } = form;
  return (
    <FormSection title={t("patientForm.contact")}>
      <FormField label={t("patients.phone")} error={formState.errors.phone_e164?.message}>
        <Input placeholder="+421 9..." {...register("phone_e164")} />
      </FormField>
      <FormField label={t("auth.email")} error={formState.errors.email?.message}>
        <Input type="email" {...register("email")} />
      </FormField>
    </FormSection>
  );
}

export function InsuranceSection({ form }: FormProps) {
  const t = useTranslations();
  const { register, watch, formState } = form;
  return (
    <FormSection title={t("patientForm.insurance")}>
      <FormField required label={t("patientForm.insuranceStatus")} error={formState.errors.insurance_status?.message}>
        <Select {...register("insurance_status")}>
          <option value="" disabled>—</option>
          {(["unknown", "present", "absent"] as const).map((value) => (
            <option key={value} value={value}>
              {t(`patientForm.insuranceOptions.${value}`)}
            </option>
          ))}
        </Select>
      </FormField>
      {watch("insurance_status") === "present" && (
        <>
          <FormField label={t("patientForm.insuranceName")} error={formState.errors.insurance_name?.message}>
            <Input {...register("insurance_name")} />
          </FormField>
          <FormField label={t("patientForm.insuranceCode")} error={formState.errors.insurance_code?.message}>
            <Input {...register("insurance_code")} />
          </FormField>
        </>
      )}
    </FormSection>
  );
}

export function AddressSection({ form }: FormProps) {
  const t = useTranslations();
  const { register, formState } = form;
  return (
    <FormSection title={t("patientForm.address")}>
      <FormField label={t("patientForm.street")}>
        <Input {...register("address_street")} />
      </FormField>
      <FormField label={t("patientForm.houseNumber")}>
        <Input {...register("address_house_number")} />
      </FormField>
      <FormField label={t("patientForm.apartment")}>
        <Input {...register("address_apartment")} />
      </FormField>
      <FormField label={t("patientForm.city")}>
        <Input {...register("address_city")} />
      </FormField>
      <FormField label={t("patientForm.postalCode")}>
        <Input {...register("address_postal_code")} />
      </FormField>
      <FormField label={t("patientForm.countryCode")} error={formState.errors.address_country_code?.message}>
        <Input maxLength={2} {...register("address_country_code")} />
      </FormField>
    </FormSection>
  );
}

export function EmergencyContactSection({ form }: FormProps) {
  const t = useTranslations();
  const { register, formState } = form;
  return (
    <FormSection
      title={t("patientForm.emergencyContact")}
      description={t("patientForm.optional")}
    >
      <FormField label={t("patientForm.firstName")} error={formState.errors.contact_first_name?.message}>
        <Input {...register("contact_first_name")} />
      </FormField>
      <FormField label={t("patientForm.lastName")} error={formState.errors.contact_last_name?.message}>
        <Input {...register("contact_last_name")} />
      </FormField>
      <FormField label={t("patientForm.relationship")} error={formState.errors.contact_relationship?.message}>
        <Input {...register("contact_relationship")} />
      </FormField>
      <FormField label={t("patients.phone")} error={formState.errors.contact_phone_e164?.message}>
        <Input placeholder="+421 9..." {...register("contact_phone_e164")} />
      </FormField>
    </FormSection>
  );
}

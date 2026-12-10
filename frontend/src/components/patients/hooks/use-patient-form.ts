"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ApiError, apiMutation } from "@/lib/api/client";
import type { PatientDetail } from "@/lib/api/types";

export const patientFormSchema = z.object({
  first_name: z.string().trim().min(1, "required").max(100, "tooLong"),
  last_name: z.string().trim().min(1, "required").max(100, "tooLong"),
  date_of_birth: z.string().min(1, "required").refine((value) => !value || value <= new Date().toLocaleDateString("en-CA"), "futureDate"),
  gender: z.enum(["male", "female", "other", "unknown", ""]),
  phone_e164: z
    .string()
    .regex(/^\+[1-9][0-9 ]{7,25}$/, "phone")
    .refine((value) => /^\+[1-9][0-9]{7,14}$/.test(value.replaceAll(" ", "")), "phone")
    .optional()
    .or(z.literal("")),
  email: z.email("email").optional().or(z.literal("")),
  citizenship_country_code: z
    .string()
    .length(2, "country")
    .optional()
    .or(z.literal("")),
  rodne_number: z.string().optional().refine((value) => {
    if (!value?.trim()) return true;
    const compact = value.replaceAll(" ", "");
    if (!/^\d{6}\/\d{3,4}$/.test(compact)) return false;
    const digits = compact.replace("/", "");
    return digits.length !== 10 || Number(digits) % 11 === 0;
  }, "identifier"),
  insurance_status: z.enum(["present", "absent", "unknown", ""]),
  insurance_name: z.string().optional(),
  insurance_code: z.string().optional(),
  address_street: z.string().optional(),
  address_house_number: z.string().optional(),
  address_apartment: z.string().optional(),
  address_city: z.string().optional(),
  address_postal_code: z.string().optional(),
  address_country_code: z.string().length(2, "country").optional().or(z.literal("")),
  contact_first_name: z.string().optional(),
  contact_last_name: z.string().optional(),
  contact_relationship: z.string().optional(),
  contact_phone_e164: z
    .string()
    .regex(/^\+[1-9][0-9 ]{7,25}$/, "phone")
    .refine((value) => /^\+[1-9][0-9]{7,14}$/.test(value.replaceAll(" ", "")), "phone")
    .optional()
    .or(z.literal("")),
}).superRefine((values, ctx) => {
  if (!values.gender || values.gender === "unknown") {
    ctx.addIssue({ code: "custom", path: ["gender"], message: "required" });
  }
  if (!values.insurance_status) {
    ctx.addIssue({ code: "custom", path: ["insurance_status"], message: "required" });
  }
  if (values.insurance_status === "present" && !values.insurance_name?.trim() && !values.insurance_code?.trim()) {
    ctx.addIssue({ code: "custom", path: ["insurance_name"], message: "insurance" });
    ctx.addIssue({ code: "custom", path: ["insurance_code"], message: "insurance" });
  }
  const contactStarted = [values.contact_first_name, values.contact_last_name, values.contact_relationship, values.contact_phone_e164].some((value) => value?.trim());
  if (contactStarted) {
    for (const field of ["contact_first_name", "contact_last_name", "contact_relationship", "contact_phone_e164"] as const) {
      if (!values[field]?.trim()) ctx.addIssue({ code: "custom", path: [field], message: "required" });
    }
  }
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;

export function usePatientForm(patient?: PatientDetail) {
  const t = useTranslations();
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    mode: "onChange",
    defaultValues: getPatientDefaults(patient),
  });

  async function submit(values: PatientFormValues) {
    setServerError("");
    const payload = toPatientPayload(values);

    try {
      const saved = patient
        ? await updatePatient(patient, values, payload)
        : await apiMutation<PatientDetail>("/api/patients", "POST", {
            ...payload.base,
            address: payload.address,
            emergency_contacts: payload.contacts,
          });
      router.replace(`/patients/${saved.id}`);
      router.refresh();
    } catch (error) {
      const apiError = error as ApiError;
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as keyof PatientFormValues, { message });
      }
      const message = apiError.message === "This patient identifier is already in use"
        ? t("validation.identifierTaken")
        : apiError.message || t(`errors.${apiError.code}`);
      if (apiError.message === "This patient identifier is already in use") {
        form.setError("rodne_number", { message: "identifierTaken" });
      }
      setServerError(message);
      toast.error(message);
    }
  }

  return {
    ...form,
    serverError,
    insuranceStatus: form.watch("insurance_status"),
    submit: form.handleSubmit(submit),
    cancel: () => router.back(),
  };
}

function getPatientDefaults(patient?: PatientDetail): PatientFormValues {
  return {
    first_name: patient?.first_name ?? "",
    last_name: patient?.last_name ?? "",
    date_of_birth: patient?.date_of_birth ?? "",
    gender: patient?.gender === "unknown" ? "" : patient?.gender ?? "",
    phone_e164: patient?.phone_e164 ?? "",
    email: patient?.email ?? "",
    citizenship_country_code: patient?.citizenship_country_code ?? "SK",
    rodne_number:
      patient?.identifiers.find(
        (item) =>
          item.is_active && item.identifier_type === "rodne_number",
      )?.identifier_value ?? "",
    insurance_status: patient?.insurance_status ?? "",
    insurance_name: patient?.insurance_name ?? "",
    insurance_code: patient?.insurance_code ?? "",
    address_street: patient?.address?.street ?? "",
    address_house_number: patient?.address?.house_number ?? "",
    address_apartment: patient?.address?.apartment ?? "",
    address_city: patient?.address?.city ?? "",
    address_postal_code: patient?.address?.postal_code ?? "",
    address_country_code: patient?.address?.country_code ?? "SK",
  };
}

function toPatientPayload(values: PatientFormValues) {
  return {
    base: {
      first_name: values.first_name,
      last_name: values.last_name,
      date_of_birth: values.date_of_birth,
      gender: values.gender,
      citizenship_country_code: values.citizenship_country_code || null,
      phone_e164: values.phone_e164?.replaceAll(" ", "") || null,
      email: values.email || null,
      insurance_status: values.insurance_status,
      insurance_name: values.insurance_name || null,
      insurance_code: values.insurance_code || null,
      rodne_number: values.rodne_number || null,
    },
    address: {
      street: values.address_street || null,
      house_number: values.address_house_number || null,
      apartment: values.address_apartment || null,
      city: values.address_city || null,
      postal_code: values.address_postal_code || null,
      country_code: values.address_country_code || null,
    },
    contacts:
      values.contact_first_name && values.contact_phone_e164
        ? [{
            first_name: values.contact_first_name,
            last_name: values.contact_last_name || "",
            relationship: values.contact_relationship || "contact",
            phone_e164: values.contact_phone_e164.replaceAll(" ", ""),
          }]
        : [],
  };
}

async function updatePatient(
  patient: PatientDetail,
  values: PatientFormValues,
  payload: ReturnType<typeof toPatientPayload>,
) {
  const updated = await apiMutation<PatientDetail>(
    `/api/patients/${patient.id}`,
    "PATCH",
    payload.base,
  );
  await apiMutation(
    `/api/patients/${patient.id}/address`,
    "PUT",
    payload.address,
  );
  if (payload.contacts[0]) {
    await apiMutation(
      `/api/patients/${patient.id}/emergency-contacts`,
      "POST",
      payload.contacts[0],
    );
  }
  return updated;
}

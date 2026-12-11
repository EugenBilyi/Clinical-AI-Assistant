"use client";

import { useTranslations } from "next-intl";

import { ApiError } from "@/lib/api/client";

const details: Record<string, string> = {
  "Appointment time must be in the future": "pastAppointment",
  "A closed appointment cannot be rescheduled": "closedAppointment",
  "This doctor already has an overlapping appointment": "overlappingAppointment",
  "Discontinue the active visit before cancelling its appointment": "activeVisit",
  "Only the assigned doctor can start this visit": "assignedDoctor",
  "The appointment must be marked as arrived": "arrivalRequired",
  "A visit already exists for this appointment": "visitExists",
  "Only an arrived appointment can be fulfilled": "arrivalRequired",
  "Medical record must be completed before completing the visit": "recordRequired",
  "Medical record can only be completed during an active visit": "recordActiveVisit",
  "Medical record can only be edited during a visit": "recordActiveVisit",
  "Completed records can only be changed through amendment": "recordAmendment",
  "Vital signs can only be added during an active visit": "vitalsActiveVisit",
  "Active allergies must be deactivated before selecting no_known_allergies": "activeAllergies",
  "Add at least one allergy before using allergies_known": "allergyRequired",
  "An active user already has this email": "emailInUse",
  "Cannot reset the password of an inactive user": "inactiveUser",
  "This patient identifier is already in use": "identifierInUse",
  "Complaints, anamnesis, examination, diagnosis, and recommendations are required": "recordFieldsRequired",
};

export function useApiErrorMessage() {
  const t = useTranslations();
  return (error: unknown): string => {
    if (!(error instanceof ApiError)) return t("errors.network_error");
    const detail = details[error.message];
    if (detail) return t(`errors.details.${detail}`);
    if (
      error.message.startsWith("Appointment status cannot change from ") ||
      error.message.startsWith("Visit status cannot change from ")
    ) {
      return t("errors.details.statusChanged");
    }
    if (
      (error.code === "conflict" || error.code === "validation_error") &&
      error.message !== "The request conflicts with existing data" &&
      error.message !== "Request failed"
    ) {
      return error.message;
    }
    return t.has(`errors.${error.code}`)
      ? t(`errors.${error.code}`)
      : t("errors.request_error");
  };
}

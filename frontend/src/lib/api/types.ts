export type RoleCode = "registrar" | "doctor" | "administrator";
export type DateFormat =
  | "DD.MM.YYYY"
  | "DD/MM/YYYY"
  | "MM/DD/YYYY"
  | "YYYY-MM-DD";

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string | null;
  date_format: DateFormat;
  role_code: RoleCode;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export interface ApiErrorBody {
  code?: string;
  message?: string;
  detail?: Array<{ loc: Array<string | number>; msg: string; type: string }>;
}

export type PatientIdentifier = {
  id: string;
  identifier_type: string;
  identifier_value: string;
  is_active: boolean;
  created_at: string;
};

export interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: "male" | "female" | "other" | "unknown";
  phone_e164: string | null;
  email: string | null;
  active_identifier: string | null;
  is_active: boolean;
}

export interface PatientDetail extends Omit<
  Patient,
  "active_identifier"
> {
  citizenship_country_code: string | null;
  insurance_status: "present" | "absent" | "unknown";
  insurance_name: string | null;
  insurance_code: string | null;
  created_at: string;
  updated_at: string;
  identifiers: PatientIdentifier[];
  address: {
    id: string;
    patient_id: string;
    street: string | null;
    house_number: string | null;
    apartment: string | null;
    city: string | null;
    postal_code: string | null;
    country_code: string | null;
  } | null;
  emergency_contacts: Array<{
    id: string;
    patient_id: string;
    first_name: string;
    last_name: string;
    relationship: string;
    phone_e164: string;
    is_active: boolean;
  }>;
}

export interface Appointment {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  start_at: string;
  duration_minutes: number;
  reason: string;
  status: "planned" | "arrived" | "cancelled" | "no_show" | "fulfilled";
  created_at: string;
  updated_at: string;
}

export interface Visit {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  appointment_id: string | null;
  status: "in_progress" | "on_hold" | "completed" | "discontinued" | "planned";
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecord {
  id: string;
  visit_id: string;
  patient_id: string;
  author_id: string;
  status: "draft" | "completed";
  complaints: string | null;
  anamnesis: string | null;
  examination: string | null;
  diagnosis_text: string | null;
  diagnosis_icd10_code: string | null;
  recommendations: string | null;
  completed_at: string | null;
  completed_by_id: string | null;
  created_at: string;
  updated_at: string;
}

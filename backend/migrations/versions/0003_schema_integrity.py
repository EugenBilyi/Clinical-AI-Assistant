"""Validate and strengthen the domain schema.

Revision ID: 0003_schema_integrity
Revises: 0002_domain_schema
"""

from collections.abc import Sequence

from alembic import op
from sqlalchemy import inspect

revision: str = "0003_schema_integrity"
down_revision: str | Sequence[str] | None = "0002_domain_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

EXPECTED_COLUMNS = {
    "allergies": {
        "id", "patient_id", "allergen", "reaction", "duration_years",
        "starts_at_or_changed_at", "is_active", "created_at", "updated_at",
        "updated_by_id",
    },
    "allergy_profiles": {
        "id", "patient_id", "status", "updated_at", "updated_by_id",
    },
    "appointment_history": {
        "id", "appointment_id", "actor_id", "action", "field_name",
        "old_value", "new_value", "reason", "created_at",
    },
    "appointments": {
        "id", "patient_id", "doctor_id", "created_by_id", "start_at",
        "duration_minutes", "reason", "status", "created_at", "updated_at",
    },
    "audit_events": {
        "id", "actor_id", "event_type", "patient_id", "object_type",
        "object_id", "changed_fields", "created_at",
    },
    "medical_record_amendments": {
        "id", "medical_record_id", "author_id", "field_name", "old_value",
        "new_value", "reason", "created_at",
    },
    "medical_records": {
        "id", "visit_id", "patient_id", "author_id", "status", "complaints",
        "anamnesis", "examination", "diagnosis_text",
        "diagnosis_icd10_code", "recommendations", "created_at", "updated_at",
        "completed_at", "completed_by_id",
    },
    "patient_addresses": {
        "id", "patient_id", "street", "house_number", "apartment", "city",
        "postal_code", "country_code", "created_at", "updated_at",
        "updated_by_id",
    },
    "patient_emergency_contacts": {
        "id", "patient_id", "first_name", "last_name", "relationship",
        "phone_e164", "is_active", "created_at", "updated_at", "updated_by_id",
    },
    "patient_identifiers": {
        "id", "patient_id", "identifier_type", "identifier_value", "is_active",
        "created_at", "updated_at", "changed_by_id",
    },
    "patients": {
        "id", "first_name", "last_name", "date_of_birth", "gender",
        "citizenship_country_code", "phone_e164", "email", "insurance_status",
        "insurance_name", "insurance_code", "is_active", "created_at",
        "updated_at", "created_by_id", "updated_by_id",
    },
    "roles": {"id", "code", "name_en", "created_at"},
    "therapies": {
        "id", "patient_id", "medication_name", "dosage",
        "administration_route", "frequency", "start_date", "end_date",
        "end_reason", "status", "created_at", "updated_at", "updated_by_id",
    },
    "user_sessions": {
        "id", "user_id", "token_hash", "created_at", "revoked_at",
        "revoked_by_id",
    },
    "users": {
        "id", "email", "password_hash", "first_name", "last_name", "role_id",
        "is_active", "must_change_password", "created_at", "updated_at",
        "deactivated_at", "deactivated_by_id",
    },
    "visit_clinical_snapshots": {
        "id", "visit_id", "allergy_profile_status", "allergies_snapshot",
        "therapies_snapshot", "captured_at", "captured_by_id",
    },
    "visit_status_history": {
        "id", "visit_id", "actor_id", "new_status", "reason", "created_at",
    },
    "visits": {
        "id", "patient_id", "doctor_id", "appointment_id", "status",
        "started_at", "started_by_id", "completed_at", "completed_by_id",
        "created_at", "updated_at",
    },
    "vital_signs": {
        "id", "visit_id", "systolic_blood_pressure",
        "diastolic_blood_pressure", "pulse", "height_cm", "weight_kg",
        "measured_at", "author_id", "created_at", "updated_at",
    },
}

EXPECTED_INDEXES = {
    "ix_appointments_doctor_start",
    "ix_appointments_patient",
    "ix_audit_events_actor",
    "ix_audit_events_created_at",
    "ix_audit_events_patient",
    "ix_visits_doctor",
    "ix_visits_patient",
    "ux_active_rodne_number",
    "ux_active_temporary_identifier",
    "ux_users_active_email",
}

EXPECTED_FOREIGN_KEYS = {
    ("allergies", "allergies_patient_id_fkey"),
    ("allergies", "allergies_updated_by_id_fkey"),
    ("allergy_profiles", "allergy_profiles_patient_id_fkey"),
    ("allergy_profiles", "allergy_profiles_updated_by_id_fkey"),
    ("appointment_history", "appointment_history_actor_id_fkey"),
    ("appointment_history", "appointment_history_appointment_id_fkey"),
    ("appointments", "appointments_created_by_id_fkey"),
    ("appointments", "appointments_doctor_id_fkey"),
    ("appointments", "appointments_patient_id_fkey"),
    ("audit_events", "audit_events_actor_id_fkey"),
    ("audit_events", "audit_events_patient_id_fkey"),
    ("medical_record_amendments", "medical_record_amendments_author_id_fkey"),
    (
        "medical_record_amendments",
        "medical_record_amendments_medical_record_id_fkey",
    ),
    ("medical_records", "medical_records_author_id_fkey"),
    ("medical_records", "medical_records_completed_by_id_fkey"),
    ("medical_records", "medical_records_patient_id_fkey"),
    ("medical_records", "medical_records_visit_id_fkey"),
    ("patient_addresses", "patient_addresses_patient_id_fkey"),
    ("patient_addresses", "patient_addresses_updated_by_id_fkey"),
    (
        "patient_emergency_contacts",
        "patient_emergency_contacts_patient_id_fkey",
    ),
    (
        "patient_emergency_contacts",
        "patient_emergency_contacts_updated_by_id_fkey",
    ),
    ("patient_identifiers", "patient_identifiers_changed_by_id_fkey"),
    ("patient_identifiers", "patient_identifiers_patient_id_fkey"),
    ("patients", "patients_created_by_id_fkey"),
    ("patients", "patients_updated_by_id_fkey"),
    ("therapies", "therapies_patient_id_fkey"),
    ("therapies", "therapies_updated_by_id_fkey"),
    ("user_sessions", "user_sessions_revoked_by_id_fkey"),
    ("user_sessions", "user_sessions_user_id_fkey"),
    ("users", "users_deactivated_by_id_fkey"),
    ("users", "users_role_id_fkey"),
    (
        "visit_clinical_snapshots",
        "visit_clinical_snapshots_captured_by_id_fkey",
    ),
    ("visit_clinical_snapshots", "visit_clinical_snapshots_visit_id_fkey"),
    ("visit_status_history", "visit_status_history_actor_id_fkey"),
    ("visit_status_history", "visit_status_history_visit_id_fkey"),
    ("visits", "visits_appointment_id_fkey"),
    ("visits", "visits_completed_by_id_fkey"),
    ("visits", "visits_doctor_id_fkey"),
    ("visits", "visits_patient_id_fkey"),
    ("visits", "visits_started_by_id_fkey"),
    ("vital_signs", "vital_signs_author_id_fkey"),
    ("vital_signs", "vital_signs_visit_id_fkey"),
}

UPDATED_AT_TABLES = (
    "allergies",
    "allergy_profiles",
    "appointments",
    "medical_records",
    "patient_addresses",
    "patient_emergency_contacts",
    "patient_identifiers",
    "patients",
    "therapies",
    "users",
    "visits",
    "vital_signs",
)


def _validate_schema() -> None:
    schema = inspect(op.get_bind())
    actual_tables = set(schema.get_table_names())
    expected_tables = set(EXPECTED_COLUMNS)

    missing_tables = sorted(expected_tables - actual_tables)
    if missing_tables:
        raise RuntimeError(
            "Domain schema is incomplete; missing tables: "
            + ", ".join(missing_tables)
        )

    errors: list[str] = []
    for table_name, expected_columns in EXPECTED_COLUMNS.items():
        actual_columns = {
            column["name"] for column in schema.get_columns(table_name)
        }
        if actual_columns != expected_columns:
            errors.append(
                f"{table_name} columns: expected {sorted(expected_columns)}, "
                f"found {sorted(actual_columns)}"
            )

    actual_indexes = {
        index["name"]
        for table_name in expected_tables
        for index in schema.get_indexes(table_name)
        if index["name"]
    }
    missing_indexes = sorted(EXPECTED_INDEXES - actual_indexes)
    if missing_indexes:
        errors.append("missing indexes: " + ", ".join(missing_indexes))

    actual_foreign_keys = {
        (table_name, foreign_key["name"])
        for table_name in expected_tables
        for foreign_key in schema.get_foreign_keys(table_name)
        if foreign_key["name"]
    }
    missing_foreign_keys = sorted(
        EXPECTED_FOREIGN_KEYS - actual_foreign_keys
    )
    if missing_foreign_keys:
        errors.append(
            "missing foreign keys: "
            + ", ".join(
                f"{table}.{name}" for table, name in missing_foreign_keys
            )
        )

    required_constraints = {
        ("patients", "patients_gender_check"),
        ("patients", "patients_insurance_details_check"),
        ("patients", "patients_insurance_status_check"),
        ("appointments", "appointments_duration_check"),
        ("appointments", "appointments_status_check"),
        ("visits", "visits_completed_fields_check"),
        ("visits", "visits_status_check"),
        ("medical_records", "medical_records_status_check"),
        ("medical_records", "medical_records_visit_id_key"),
        ("patient_identifiers", "patient_identifiers_type_check"),
        ("allergy_profiles", "allergy_profiles_status_check"),
        ("therapies", "therapies_dates_check"),
        ("therapies", "therapies_status_check"),
        ("vital_signs", "vital_signs_at_least_one_check"),
    }
    actual_constraints = {
        (table_name, constraint["name"])
        for table_name in expected_tables
        for constraint in [
            *schema.get_check_constraints(table_name),
            *schema.get_unique_constraints(table_name),
            schema.get_pk_constraint(table_name),
        ]
        if constraint["name"]
    }
    missing_constraints = sorted(
        required_constraints - actual_constraints
    )
    if missing_constraints:
        errors.append(
            "missing constraints: "
            + ", ".join(f"{table}.{name}" for table, name in missing_constraints)
        )

    if errors:
        raise RuntimeError(
            "Existing domain schema does not match 0002_domain_schema: "
            + "; ".join(errors)
        )


def upgrade() -> None:
    _validate_schema()

    op.create_unique_constraint(
        "ux_appointments_identity",
        "appointments",
        ["id", "patient_id", "doctor_id"],
    )
    op.create_unique_constraint(
        "ux_visits_patient_identity",
        "visits",
        ["id", "patient_id"],
    )

    op.drop_constraint(
        "visits_appointment_id_fkey",
        "visits",
        type_="foreignkey",
    )
    op.create_foreign_key(
        "visits_appointment_identity_fkey",
        "visits",
        "appointments",
        ["appointment_id", "patient_id", "doctor_id"],
        ["id", "patient_id", "doctor_id"],
    )

    op.drop_constraint(
        "medical_records_visit_id_fkey",
        "medical_records",
        type_="foreignkey",
    )
    op.create_foreign_key(
        "medical_records_visit_patient_fkey",
        "medical_records",
        "visits",
        ["visit_id", "patient_id"],
        ["id", "patient_id"],
    )

    op.create_check_constraint(
        "medical_records_completed_fields_check",
        "medical_records",
        """
        status <> 'completed' OR (
            completed_at IS NOT NULL
            AND completed_by_id IS NOT NULL
            AND NULLIF(BTRIM(complaints), '') IS NOT NULL
            AND NULLIF(BTRIM(anamnesis), '') IS NOT NULL
            AND NULLIF(BTRIM(examination), '') IS NOT NULL
            AND NULLIF(BTRIM(diagnosis_text), '') IS NOT NULL
            AND NULLIF(BTRIM(recommendations), '') IS NOT NULL
        )
        """,
    )

    op.execute(
        """
        CREATE FUNCTION public.set_updated_at()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $function$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $function$
        """
    )
    for table_name in UPDATED_AT_TABLES:
        op.execute(
            f"""
            CREATE TRIGGER trg_{table_name}_set_updated_at
            BEFORE UPDATE ON public.{table_name}
            FOR EACH ROW
            EXECUTE FUNCTION public.set_updated_at()
            """
        )


def downgrade() -> None:
    raise RuntimeError(
        "0003_schema_integrity is not automatically reversible because "
        "removing its constraints could permit inconsistent clinical data."
    )

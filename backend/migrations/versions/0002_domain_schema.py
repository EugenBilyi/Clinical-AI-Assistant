"""Adopt and reproduce the agreed Clinical NIS database schema.

Revision ID: 0002_domain_schema
Revises: 0001_baseline
"""

from collections.abc import Sequence
from pathlib import Path

from alembic import op
from sqlalchemy import inspect, text

revision: str = "0002_domain_schema"
down_revision: str | Sequence[str] | None = "0001_baseline"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


ROLE_INITIAL_DATA = (
    (
        "10000000-0000-0000-0000-000000000001",
        "registrar",
        "Registrar",
    ),
    (
        "10000000-0000-0000-0000-000000000002",
        "doctor",
        "Doctor",
    ),
    (
        "10000000-0000-0000-0000-000000000003",
        "administrator",
        "Administrator",
    ),
)

EXPECTED_TABLES = {
    "allergies",
    "allergy_profiles",
    "appointment_history",
    "appointments",
    "audit_events",
    "medical_record_amendments",
    "medical_records",
    "patient_addresses",
    "patient_emergency_contacts",
    "patient_identifiers",
    "patients",
    "roles",
    "therapies",
    "user_sessions",
    "users",
    "visit_clinical_snapshots",
    "visit_status_history",
    "visits",
    "vital_signs",
}


def upgrade() -> None:
    bind = op.get_bind()
    existing_tables = set(inspect(bind).get_table_names())
    missing_tables = EXPECTED_TABLES - existing_tables

    if missing_tables == EXPECTED_TABLES:
        schema_path = (
            Path(__file__).resolve().parents[1]
            / "schema"
            / "0002_domain_schema.sql"
        )
        schema_sql = "\n".join(
            line
            for line in schema_path.read_text(encoding="utf-8").splitlines()
            if not line.lstrip().startswith("--")
        )
        for statement in schema_sql.split(";"):
            if statement.strip():
                bind.exec_driver_sql(statement)
        bind.exec_driver_sql("SET search_path TO public")
    elif missing_tables:
        missing = ", ".join(sorted(missing_tables))
        raise RuntimeError(
            "The database contains a partial domain schema. "
            f"Missing tables: {missing}. Manual reconciliation is required."
        )

    bind.execute(
        text(
            """
            INSERT INTO public.roles (id, code, name_en)
            VALUES (
                CAST(:id AS uuid),
                :code,
                :name_en
            )
            ON CONFLICT (code) DO UPDATE
            SET name_en = EXCLUDED.name_en
            """
        ),
        [
            {
                "id": role_id,
                "code": code,
                "name_en": name_en,
            }
            for role_id, code, name_en in ROLE_INITIAL_DATA
        ],
    )


def downgrade() -> None:
    raise RuntimeError(
        "0002_domain_schema is the application schema baseline and is not "
        "automatically reversible because existing data must not be removed."
    )


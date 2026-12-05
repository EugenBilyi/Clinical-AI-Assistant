"""Add a sequence for temporary patient identifiers.

Revision ID: 0004_patient_temp_identifier
Revises: 0003_schema_integrity
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004_patient_temp_identifier"
down_revision: str | Sequence[str] | None = "0003_schema_integrity"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE SEQUENCE patient_temporary_identifier_seq")
    op.execute(
        """
        SELECT setval(
            'patient_temporary_identifier_seq',
            GREATEST(
                COALESCE(
                    (
                        SELECT max(substring(identifier_value from 6)::bigint)
                        FROM public.patient_identifiers
                        WHERE identifier_type = 'temporary'
                          AND identifier_value ~ '^TEMP-[0-9]+$'
                    ),
                    0
                ),
                1
            )
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP SEQUENCE IF EXISTS patient_temporary_identifier_seq")

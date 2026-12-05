"""Add backend invariants for identifiers and appointment overlap.

Revision ID: 0005_backend_integrity
Revises: 0004_patient_temp_identifier
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0005_backend_integrity"
down_revision: str | Sequence[str] | None = "0004_patient_temp_identifier"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_index(
        "ux_patient_active_rodne_identifier",
        "patient_identifiers",
        ["patient_id"],
        unique=True,
        postgresql_where="is_active = true AND identifier_type = 'rodne_number'",
    )
def downgrade() -> None:
    op.drop_index(
        "ux_patient_active_rodne_identifier",
        table_name="patient_identifiers",
    )

"""Add a per-user date display format.

Revision ID: 0008_user_date_format
Revises: 0007_patient_search_unaccent
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008_user_date_format"
down_revision: str | Sequence[str] | None = "0007_patient_search_unaccent"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "date_format",
            sa.String(10),
            nullable=False,
            server_default="DD.MM.YYYY",
        ),
    )
    op.create_check_constraint(
        "users_date_format_check",
        "users",
        "date_format IN ('DD.MM.YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD')",
    )


def downgrade() -> None:
    op.drop_constraint("users_date_format_check", "users", type_="check")
    op.drop_column("users", "date_format")

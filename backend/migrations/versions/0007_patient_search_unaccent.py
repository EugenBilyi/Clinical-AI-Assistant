"""Enable accent-insensitive patient search.

Revision ID: 0007_patient_search_unaccent
Revises: 0006_user_display_name
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0007_patient_search_unaccent"
down_revision: str | Sequence[str] | None = "0006_user_display_name"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")


def downgrade() -> None:
    op.execute("DROP EXTENSION IF EXISTS unaccent")

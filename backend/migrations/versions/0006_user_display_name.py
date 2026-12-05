"""Add a user display name for the application header.

Revision ID: 0006_user_display_name
Revises: 0005_backend_integrity
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "0006_user_display_name"
down_revision: str | Sequence[str] | None = "0005_backend_integrity"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("display_name", sa.String(30), nullable=True))
    op.create_check_constraint(
        "users_display_name_length_check",
        "users",
        "display_name IS NULL OR char_length(BTRIM(display_name)) BETWEEN 1 AND 30",
    )


def downgrade() -> None:
    op.drop_constraint(
        "users_display_name_length_check",
        "users",
        type_="check",
    )
    op.drop_column("users", "display_name")

from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from clinical_ai.db.base import Base, CreatedAt, UpdatedAt, UuidPrimaryKey


class Role(Base):
    __tablename__ = "roles"
    __table_args__ = (
        CheckConstraint(
            "code IN ('registrar', 'doctor', 'administrator')",
            name="roles_code_check",
        ),
        UniqueConstraint("code", name="roles_code_key"),
    )

    id: Mapped[UuidPrimaryKey]
    code: Mapped[str] = mapped_column(String(32))
    name_en: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[CreatedAt]


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        Index(
            "ux_users_active_email",
            func.lower(text("email")),
            unique=True,
            postgresql_where=text("is_active = true"),
        ),
    )

    id: Mapped[UuidPrimaryKey]
    email: Mapped[str] = mapped_column(String(320))
    password_hash: Mapped[str] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    display_name: Mapped[str | None] = mapped_column(String(30))
    date_format: Mapped[str] = mapped_column(
        String(10),
        server_default="DD.MM.YYYY",
    )
    role_id: Mapped[UUID] = mapped_column(ForeignKey("roles.id"))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    must_change_password: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    deactivated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deactivated_by_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))


class UserSession(Base):
    __tablename__ = "user_sessions"
    __table_args__ = (
        UniqueConstraint("token_hash", name="user_sessions_token_hash_key"),
    )

    id: Mapped[UuidPrimaryKey]
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    token_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[CreatedAt]
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_by_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))

from uuid import UUID

from sqlalchemy import ForeignKey, Index, String, Uuid
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from clinical_ai.db.base import Base, CreatedAt, UuidPrimaryKey


class AuditEvent(Base):
    __tablename__ = "audit_events"
    __table_args__ = (
        Index("ix_audit_events_actor", "actor_id"),
        Index("ix_audit_events_patient", "patient_id"),
        Index("ix_audit_events_created_at", "created_at"),
    )

    id: Mapped[UuidPrimaryKey]
    actor_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))
    event_type: Mapped[str] = mapped_column(String(64))
    patient_id: Mapped[UUID | None] = mapped_column(ForeignKey("patients.id"))
    object_type: Mapped[str | None] = mapped_column(String(64))
    object_id: Mapped[UUID | None] = mapped_column(Uuid)
    changed_fields: Mapped[dict | list | None] = mapped_column(JSONB)
    created_at: Mapped[CreatedAt]

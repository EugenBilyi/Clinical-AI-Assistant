from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from clinical_ai.db.base import Base, CreatedAt, UpdatedAt, UuidPrimaryKey


class Appointment(Base):
    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint(
            "duration_minutes > 0 AND duration_minutes <= 480",
            name="appointments_duration_check",
        ),
        CheckConstraint(
            "status IN ('planned', 'arrived', 'cancelled', 'no_show', 'fulfilled')",
            name="appointments_status_check",
        ),
        UniqueConstraint(
            "id", "patient_id", "doctor_id",
            name="ux_appointments_identity",
        ),
        Index("ix_appointments_doctor_start", "doctor_id", "start_at"),
        Index("ix_appointments_patient", "patient_id"),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    doctor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    created_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    duration_minutes: Mapped[int] = mapped_column(Integer, server_default=text("30"))
    reason: Mapped[str] = mapped_column(String(1000))
    status: Mapped[str] = mapped_column(String(16), server_default=text("'planned'"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]


class AppointmentHistory(Base):
    __tablename__ = "appointment_history"

    id: Mapped[UuidPrimaryKey]
    appointment_id: Mapped[UUID] = mapped_column(ForeignKey("appointments.id"))
    actor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(32))
    field_name: Mapped[str | None] = mapped_column(String(64))
    old_value: Mapped[str | None] = mapped_column(Text)
    new_value: Mapped[str | None] = mapped_column(Text)
    reason: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[CreatedAt]


class Visit(Base):
    __tablename__ = "visits"
    __table_args__ = (
        CheckConstraint(
            "status IN ('planned', 'in_progress', 'on_hold', 'completed', 'discontinued')",
            name="visits_status_check",
        ),
        CheckConstraint(
            "status <> 'completed' OR (completed_at IS NOT NULL AND completed_by_id IS NOT NULL)",
            name="visits_completed_fields_check",
        ),
        ForeignKeyConstraint(
            ["appointment_id", "patient_id", "doctor_id"],
            ["appointments.id", "appointments.patient_id", "appointments.doctor_id"],
            name="visits_appointment_identity_fkey",
        ),
        UniqueConstraint(
            "id", "patient_id",
            name="ux_visits_patient_identity",
        ),
        UniqueConstraint("appointment_id", name="visits_appointment_id_key"),
        Index("ix_visits_patient", "patient_id"),
        Index("ix_visits_doctor", "doctor_id"),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    doctor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    appointment_id: Mapped[UUID | None]
    status: Mapped[str] = mapped_column(String(16), server_default=text("'planned'"))
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    started_by_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_by_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]


class VisitStatusHistory(Base):
    __tablename__ = "visit_status_history"

    id: Mapped[UuidPrimaryKey]
    visit_id: Mapped[UUID] = mapped_column(ForeignKey("visits.id"))
    actor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    new_status: Mapped[str] = mapped_column(String(16))
    reason: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[CreatedAt]

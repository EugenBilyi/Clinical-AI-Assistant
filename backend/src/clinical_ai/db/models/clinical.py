from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from clinical_ai.db.base import Base, CreatedAt, UpdatedAt, UuidPrimaryKey


class MedicalRecord(Base):
    __tablename__ = "medical_records"
    __table_args__ = (
        CheckConstraint(
            "status IN ('draft', 'completed')",
            name="medical_records_status_check",
        ),
        CheckConstraint(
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
            name="medical_records_completed_fields_check",
        ),
        ForeignKeyConstraint(
            ["visit_id", "patient_id"],
            ["visits.id", "visits.patient_id"],
            name="medical_records_visit_patient_fkey",
        ),
        UniqueConstraint("visit_id", name="medical_records_visit_id_key"),
    )

    id: Mapped[UuidPrimaryKey]
    visit_id: Mapped[UUID]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    author_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(String(16), server_default=text("'draft'"))
    complaints: Mapped[str | None] = mapped_column(Text)
    anamnesis: Mapped[str | None] = mapped_column(Text)
    examination: Mapped[str | None] = mapped_column(Text)
    diagnosis_text: Mapped[str | None] = mapped_column(Text)
    diagnosis_icd10_code: Mapped[str | None] = mapped_column(String(20))
    recommendations: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_by_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id"))


class MedicalRecordAmendment(Base):
    __tablename__ = "medical_record_amendments"

    id: Mapped[UuidPrimaryKey]
    medical_record_id: Mapped[UUID] = mapped_column(ForeignKey("medical_records.id"))
    author_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    field_name: Mapped[str] = mapped_column(String(64))
    old_value: Mapped[str | None] = mapped_column(Text)
    new_value: Mapped[str | None] = mapped_column(Text)
    reason: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[CreatedAt]


class AllergyProfile(Base):
    __tablename__ = "allergy_profiles"
    __table_args__ = (
        CheckConstraint(
            "status IN ('no_known_allergies', 'allergies_known', 'unknown')",
            name="allergy_profiles_status_check",
        ),
        UniqueConstraint("patient_id", name="allergy_profiles_patient_id_key"),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    status: Mapped[str] = mapped_column(String(32))
    updated_at: Mapped[UpdatedAt]
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class Allergy(Base):
    __tablename__ = "allergies"
    __table_args__ = (
        CheckConstraint(
            "duration_years IS NULL OR duration_years >= 0",
            name="allergies_duration_check",
        ),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    allergen: Mapped[str] = mapped_column(String(255))
    reaction: Mapped[str] = mapped_column(String(1000))
    duration_years: Mapped[int | None] = mapped_column(Integer)
    starts_at_or_changed_at: Mapped[date] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class Therapy(Base):
    __tablename__ = "therapies"
    __table_args__ = (
        CheckConstraint(
            "end_date IS NULL OR start_date IS NULL OR end_date >= start_date",
            name="therapies_dates_check",
        ),
        CheckConstraint(
            "status IN ('active', 'completed', 'cancelled')",
            name="therapies_status_check",
        ),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    medication_name: Mapped[str] = mapped_column(String(255))
    dosage: Mapped[str | None] = mapped_column(String(255))
    administration_route: Mapped[str | None] = mapped_column(String(255))
    frequency: Mapped[str | None] = mapped_column(String(255))
    start_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)
    end_reason: Mapped[str | None] = mapped_column(String(1000))
    status: Mapped[str] = mapped_column(String(16), server_default=text("'active'"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class VitalSign(Base):
    __tablename__ = "vital_signs"
    __table_args__ = (
        CheckConstraint(
            "systolic_blood_pressure IS NOT NULL OR "
            "diastolic_blood_pressure IS NOT NULL OR "
            "pulse IS NOT NULL OR height_cm IS NOT NULL OR weight_kg IS NOT NULL",
            name="vital_signs_at_least_one_check",
        ),
    )

    id: Mapped[UuidPrimaryKey]
    visit_id: Mapped[UUID] = mapped_column(ForeignKey("visits.id"))
    systolic_blood_pressure: Mapped[int | None] = mapped_column(Integer)
    diastolic_blood_pressure: Mapped[int | None] = mapped_column(Integer)
    pulse: Mapped[int | None] = mapped_column(Integer)
    height_cm: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    measured_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    author_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]


class VisitClinicalSnapshot(Base):
    __tablename__ = "visit_clinical_snapshots"
    __table_args__ = (
        UniqueConstraint("visit_id", name="visit_clinical_snapshots_visit_id_key"),
    )

    id: Mapped[UuidPrimaryKey]
    visit_id: Mapped[UUID] = mapped_column(ForeignKey("visits.id"))
    allergy_profile_status: Mapped[str | None] = mapped_column(String(32))
    allergies_snapshot: Mapped[list] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb")
    )
    therapies_snapshot: Mapped[list] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb")
    )
    captured_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    captured_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))

from datetime import date
from uuid import UUID

from sqlalchemy import (
    CHAR,
    Boolean,
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from clinical_ai.db.base import Base, CreatedAt, UpdatedAt, UuidPrimaryKey


class Patient(Base):
    __tablename__ = "patients"
    __table_args__ = (
        CheckConstraint(
            "gender IN ('male', 'female', 'other', 'unknown')",
            name="patients_gender_check",
        ),
        CheckConstraint(
            "insurance_status IN ('present', 'absent', 'unknown')",
            name="patients_insurance_status_check",
        ),
        CheckConstraint(
            "insurance_status <> 'present' OR "
            "insurance_name IS NOT NULL OR insurance_code IS NOT NULL",
            name="patients_insurance_details_check",
        ),
    )

    id: Mapped[UuidPrimaryKey]
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    date_of_birth: Mapped[date] = mapped_column(Date)
    gender: Mapped[str] = mapped_column(String(16))
    citizenship_country_code: Mapped[str | None] = mapped_column(CHAR(2))
    phone_e164: Mapped[str | None] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(320))
    insurance_status: Mapped[str] = mapped_column(
        String(16), server_default=text("'unknown'")
    )
    insurance_name: Mapped[str | None] = mapped_column(String(255))
    insurance_code: Mapped[str | None] = mapped_column(String(100))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    created_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class PatientIdentifier(Base):
    __tablename__ = "patient_identifiers"
    __table_args__ = (
        CheckConstraint(
            "identifier_type IN ('rodne_number', 'temporary', 'bic', 'other')",
            name="patient_identifiers_type_check",
        ),
        Index(
            "ux_active_rodne_number",
            "identifier_value",
            unique=True,
            postgresql_where=text(
                "is_active = true AND identifier_type = 'rodne_number'"
            ),
        ),
        Index(
            "ux_active_temporary_identifier",
            "identifier_value",
            unique=True,
            postgresql_where=text(
                "is_active = true AND identifier_type = 'temporary'"
            ),
        ),
        Index(
            "ux_patient_active_rodne_identifier",
            "patient_id",
            unique=True,
            postgresql_where=text(
                "is_active = true AND identifier_type = 'rodne_number'"
            ),
        ),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    identifier_type: Mapped[str] = mapped_column(String(32))
    identifier_value: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    changed_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class PatientAddress(Base):
    __tablename__ = "patient_addresses"
    __table_args__ = (
        UniqueConstraint("patient_id", name="patient_addresses_patient_id_key"),
    )

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    street: Mapped[str | None] = mapped_column(String(255))
    house_number: Mapped[str | None] = mapped_column(String(32))
    apartment: Mapped[str | None] = mapped_column(String(32))
    city: Mapped[str | None] = mapped_column(String(100))
    postal_code: Mapped[str | None] = mapped_column(String(20))
    country_code: Mapped[str | None] = mapped_column(CHAR(2))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))


class PatientEmergencyContact(Base):
    __tablename__ = "patient_emergency_contacts"

    id: Mapped[UuidPrimaryKey]
    patient_id: Mapped[UUID] = mapped_column(ForeignKey("patients.id"))
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    relationship: Mapped[str] = mapped_column(String(100))
    phone_e164: Mapped[str] = mapped_column(String(20))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    created_at: Mapped[CreatedAt]
    updated_at: Mapped[UpdatedAt]
    updated_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))

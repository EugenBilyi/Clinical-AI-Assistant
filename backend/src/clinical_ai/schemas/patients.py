from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import EmailStr, Field, field_validator

from clinical_ai.schemas.common import ApiModel

Gender = Literal["male", "female", "other", "unknown"]
InsuranceStatus = Literal["present", "absent", "unknown"]


class PatientIdentifierResponse(ApiModel):
    id: UUID
    identifier_type: str
    identifier_value: str
    is_active: bool
    created_at: datetime


class PatientAddressRequest(ApiModel):
    street: str | None = Field(default=None, max_length=255)
    house_number: str | None = Field(default=None, max_length=32)
    apartment: str | None = Field(default=None, max_length=32)
    city: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)
    country_code: str | None = Field(default=None, min_length=2, max_length=2)


class PatientAddressResponse(PatientAddressRequest):
    id: UUID
    patient_id: UUID


class EmergencyContactRequest(ApiModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    relationship: str = Field(min_length=1, max_length=100)
    phone_e164: str = Field(min_length=8, max_length=20)

    @field_validator("phone_e164")
    @classmethod
    def validate_e164(cls, value: str) -> str:
        return _validate_e164(value)


class EmergencyContactResponse(EmergencyContactRequest):
    id: UUID
    patient_id: UUID
    is_active: bool


class PatientListItem(ApiModel):
    id: UUID
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Gender
    phone_e164: str | None
    email: EmailStr | None
    active_identifier: str | None
    is_active: bool


class CreatePatientRequest(ApiModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    date_of_birth: date
    gender: Gender
    citizenship_country_code: str | None = Field(
        default=None,
        min_length=2,
        max_length=2,
    )
    phone_e164: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    insurance_status: InsuranceStatus = "unknown"
    insurance_name: str | None = Field(default=None, max_length=255)
    insurance_code: str | None = Field(default=None, max_length=100)
    rodne_number: str | None = Field(default=None, max_length=20)
    address: PatientAddressRequest | None = None
    emergency_contacts: list[EmergencyContactRequest] = Field(default_factory=list)

    @field_validator("phone_e164")
    @classmethod
    def validate_optional_phone(cls, value: str | None) -> str | None:
        return _validate_e164(value) if value is not None else None

    @field_validator("date_of_birth")
    @classmethod
    def validate_birth_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Date of birth cannot be in the future")
        return value


class UpdatePatientRequest(ApiModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    date_of_birth: date | None = None
    gender: Gender | None = None
    citizenship_country_code: str | None = Field(
        default=None,
        min_length=2,
        max_length=2,
    )
    phone_e164: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = None
    insurance_status: InsuranceStatus | None = None
    insurance_name: str | None = Field(default=None, max_length=255)
    insurance_code: str | None = Field(default=None, max_length=100)
    rodne_number: str | None = Field(default=None, max_length=20)

    @field_validator("phone_e164")
    @classmethod
    def validate_optional_phone(cls, value: str | None) -> str | None:
        return _validate_e164(value) if value is not None else None

    @field_validator("date_of_birth")
    @classmethod
    def validate_birth_date(cls, value: date | None) -> date | None:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future")
        return value


class PatientDetail(ApiModel):
    id: UUID
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Gender
    citizenship_country_code: str | None
    phone_e164: str | None
    email: EmailStr | None
    insurance_status: InsuranceStatus
    insurance_name: str | None
    insurance_code: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    identifiers: list[PatientIdentifierResponse]
    address: PatientAddressResponse | None
    emergency_contacts: list[EmergencyContactResponse]


def _validate_e164(value: str) -> str:
    import re

    if re.fullmatch(r"\+[1-9][0-9]{7,14}", value) is None:
        raise ValueError("Phone number must use E.164 format")
    return value

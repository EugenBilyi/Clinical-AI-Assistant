from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from clinical_ai.schemas.common import ApiModel

VisitStatus = Literal["in_progress", "on_hold", "completed", "discontinued"]
RecordStatus = Literal["draft", "completed"]
AllergyProfileStatus = Literal[
    "no_known_allergies",
    "allergies_known",
    "unknown",
]
TherapyStatus = Literal["active", "completed", "cancelled"]


class VisitResponse(ApiModel):
    id: UUID
    patient_id: UUID
    patient_name: str
    doctor_id: UUID
    doctor_name: str
    appointment_id: UUID | None
    status: str
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class CreateVisitRequest(ApiModel):
    appointment_id: UUID | None = None
    patient_id: UUID | None = None


class VisitTransitionRequest(ApiModel):
    status: VisitStatus
    reason: str | None = Field(default=None, max_length=1000)


class VisitHistoryItem(ApiModel):
    id: UUID
    actor_id: UUID
    new_status: str
    reason: str | None
    created_at: datetime


class SaveMedicalRecordRequest(ApiModel):
    complaints: str | None = None
    anamnesis: str | None = None
    examination: str | None = None
    diagnosis_text: str | None = None
    diagnosis_icd10_code: str | None = Field(default=None, max_length=20)
    recommendations: str | None = None
    amendment_reason: str | None = Field(default=None, max_length=1000)


class MedicalRecordResponse(ApiModel):
    id: UUID
    visit_id: UUID
    patient_id: UUID
    author_id: UUID
    status: RecordStatus
    complaints: str | None
    anamnesis: str | None
    examination: str | None
    diagnosis_text: str | None
    diagnosis_icd10_code: str | None
    recommendations: str | None
    completed_at: datetime | None
    completed_by_id: UUID | None
    created_at: datetime
    updated_at: datetime


class VitalSignRequest(ApiModel):
    systolic_blood_pressure: int | None = Field(default=None, ge=30, le=300)
    diastolic_blood_pressure: int | None = Field(default=None, ge=20, le=200)
    pulse: int | None = Field(default=None, ge=20, le=250)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    weight_kg: float | None = Field(default=None, gt=0, le=700)


class VitalSignResponse(ApiModel):
    id: UUID
    visit_id: UUID
    systolic_blood_pressure: int | None
    diastolic_blood_pressure: int | None
    pulse: int | None
    height_cm: float | None
    weight_kg: float | None
    measured_at: datetime
    author_id: UUID


class AllergyRequest(ApiModel):
    allergen: str = Field(min_length=1, max_length=255)
    reaction: str = Field(min_length=1, max_length=1000)
    duration_years: int | None = Field(default=None, ge=0)
    starts_at_or_changed_at: date


class AllergyResponse(AllergyRequest):
    id: UUID
    patient_id: UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AllergyProfileResponse(ApiModel):
    status: AllergyProfileStatus
    allergies: list[AllergyResponse]


class AllergyProfileStatusRequest(ApiModel):
    status: AllergyProfileStatus


class TherapyRequest(ApiModel):
    medication_name: str = Field(min_length=1, max_length=255)
    dosage: str | None = Field(default=None, max_length=255)
    administration_route: str | None = Field(default=None, max_length=255)
    frequency: str | None = Field(default=None, max_length=255)
    start_date: date | None = None
    end_date: date | None = None
    end_reason: str | None = Field(default=None, max_length=1000)


class TherapyResponse(TherapyRequest):
    id: UUID
    patient_id: UUID
    status: TherapyStatus
    created_at: datetime
    updated_at: datetime


class ClinicalProfileResponse(ApiModel):
    allergy_profile: AllergyProfileResponse
    therapies: list[TherapyResponse]

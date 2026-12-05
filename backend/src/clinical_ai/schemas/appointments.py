from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from clinical_ai.schemas.common import ApiModel

AppointmentStatus = Literal["planned", "arrived", "cancelled", "no_show"]


class AppointmentResponse(ApiModel):
    id: UUID
    patient_id: UUID
    patient_name: str
    doctor_id: UUID
    doctor_name: str
    start_at: datetime
    duration_minutes: int
    reason: str
    status: str
    created_at: datetime
    updated_at: datetime


class CreateAppointmentRequest(ApiModel):
    patient_id: UUID
    doctor_id: UUID
    start_at: datetime
    duration_minutes: int = Field(default=30, ge=1, le=480)
    reason: str = Field(min_length=1, max_length=1000)


class UpdateAppointmentRequest(ApiModel):
    doctor_id: UUID | None = None
    start_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=480)
    reason: str | None = Field(default=None, min_length=1, max_length=1000)
    change_reason: str | None = Field(default=None, min_length=1, max_length=1000)


class AppointmentStatusRequest(ApiModel):
    status: AppointmentStatus
    reason: str | None = Field(default=None, min_length=1, max_length=1000)


class AppointmentHistoryItem(ApiModel):
    id: UUID
    actor_id: UUID
    action: str
    field_name: str | None
    old_value: str | None
    new_value: str | None
    reason: str | None
    created_at: datetime


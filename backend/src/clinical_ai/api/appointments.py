from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser, require_roles
from clinical_ai.core.database import get_db
from clinical_ai.schemas.appointments import (
    AppointmentHistoryItem,
    AppointmentResponse,
    AppointmentStatusRequest,
    CreateAppointmentRequest,
    UpdateAppointmentRequest,
)
from clinical_ai.services.appointments import AppointmentService

router = APIRouter(prefix="/api/appointments", tags=["appointments"])
scheduling_access = require_roles("registrar", "doctor")


@router.get("", response_model=list[AppointmentResponse])
def list_appointments(
    _current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
    patient_id: UUID | None = None,
    doctor_id: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[AppointmentResponse]:
    return AppointmentService(db).list_appointments(
        patient_id=patient_id,
        doctor_id=doctor_id,
        limit=limit,
        offset=offset,
    )


@router.get("/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: UUID,
    _current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentResponse:
    return AppointmentService(db).get_appointment(appointment_id)


@router.get(
    "/{appointment_id}/history",
    response_model=list[AppointmentHistoryItem],
)
def get_appointment_history(
    appointment_id: UUID,
    _current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
) -> list[AppointmentHistoryItem]:
    return AppointmentService(db).get_history(appointment_id)


@router.post(
    "",
    response_model=AppointmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_appointment(
    request: CreateAppointmentRequest,
    current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentResponse:
    return AppointmentService(db).create_appointment(request, current_user.id)


@router.patch("/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: UUID,
    request: UpdateAppointmentRequest,
    current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentResponse:
    return AppointmentService(db).update_appointment(
        appointment_id,
        request,
        current_user.id,
    )


@router.post("/{appointment_id}/status", response_model=AppointmentResponse)
def change_appointment_status(
    appointment_id: UUID,
    request: AppointmentStatusRequest,
    current_user: Annotated[AuthenticatedUser, Depends(scheduling_access)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentResponse:
    return AppointmentService(db).change_status(
        appointment_id,
        request.status,
        request.reason,
        current_user.id,
    )

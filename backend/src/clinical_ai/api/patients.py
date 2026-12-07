from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser, require_roles
from clinical_ai.core.database import get_db
from clinical_ai.schemas.auth import MessageResponse
from clinical_ai.schemas.patients import (
    CreatePatientRequest,
    EmergencyContactRequest,
    PatientAddressRequest,
    PatientDetail,
    PatientListItem,
    UpdatePatientRequest,
)
from clinical_ai.services.audit import AuditService
from clinical_ai.services.patients import PatientService

router = APIRouter(prefix="/api/patients", tags=["patients"])
patient_read_access = require_roles("registrar", "doctor")
patient_write_access = require_roles("registrar")


@router.get("", response_model=list[PatientListItem])
def list_patients(
    _current_user: Annotated[AuthenticatedUser, Depends(patient_read_access)],
    db: Annotated[Session, Depends(get_db)],
    query: str | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    sort_by: Literal["default", "name", "date_of_birth"] = "default",
    sort_order: Literal["asc", "desc"] = "asc",
) -> list[PatientListItem]:
    return PatientService(db).list_patients(
        query,
        limit,
        offset,
        sort_by,
        sort_order,
    )


@router.get("/{patient_id}", response_model=PatientDetail)
def get_patient(
    patient_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(patient_read_access)],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDetail:
    result = PatientService(db).get_patient(patient_id)
    AuditService(db).record(
        actor_id=current_user.id,
        event_type="patient.viewed",
        patient_id=patient_id,
        object_type="patient",
        object_id=patient_id,
        commit=True,
    )
    return result


@router.post("", response_model=PatientDetail, status_code=status.HTTP_201_CREATED)
def create_patient(
    request: CreatePatientRequest,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDetail:
    return PatientService(db).create_patient(request, current_user.id)


@router.patch("/{patient_id}", response_model=PatientDetail)
def update_patient(
    patient_id: UUID,
    request: UpdatePatientRequest,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDetail:
    return PatientService(db).update_patient(
        patient_id,
        request,
        current_user.id,
    )


@router.put("/{patient_id}/address", response_model=PatientDetail)
def upsert_address(
    patient_id: UUID,
    request: PatientAddressRequest,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDetail:
    return PatientService(db).upsert_address(
        patient_id,
        request,
        current_user.id,
    )


@router.post("/{patient_id}/emergency-contacts", response_model=PatientDetail)
def add_emergency_contact(
    patient_id: UUID,
    request: EmergencyContactRequest,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDetail:
    return PatientService(db).add_emergency_contact(
        patient_id,
        request,
        current_user.id,
    )


@router.post(
    "/{patient_id}/emergency-contacts/{contact_id}/deactivate",
    response_model=MessageResponse,
)
def deactivate_emergency_contact(
    patient_id: UUID,
    contact_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    PatientService(db).deactivate_emergency_contact(
        patient_id,
        contact_id,
        current_user.id,
    )
    return MessageResponse(message="Emergency contact deactivated")


@router.post("/{patient_id}/deactivate", response_model=MessageResponse)
def deactivate_patient(
    patient_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(patient_write_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    PatientService(db).deactivate_patient(patient_id, current_user.id)
    return MessageResponse(message="Patient deactivated")

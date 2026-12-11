from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser, require_roles
from clinical_ai.core.database import get_db
from clinical_ai.schemas.auth import MessageResponse
from clinical_ai.schemas.clinical import (
    AllergyRequest,
    AllergyProfileStatusRequest,
    ClinicalProfileResponse,
    CreateVisitRequest,
    MedicalRecordResponse,
    SaveMedicalRecordRequest,
    TherapyRequest,
    VisitHistoryItem,
    VisitResponse,
    VisitTransitionRequest,
    VitalSignRequest,
    VitalSignResponse,
)
from clinical_ai.schemas.therapy_status import TherapyStatusRequest
from clinical_ai.services.clinical import ClinicalService
from clinical_ai.services.audit import AuditService

router = APIRouter(tags=["clinical"])
doctor_access = require_roles("doctor")


@router.get("/api/visits", response_model=list[VisitResponse])
def list_visits(
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
    patient_id: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
    appointment_id: UUID | None = None,
) -> list[VisitResponse]:
    return ClinicalService(db).list_visits(
        patient_id,
        limit,
        offset,
        current_user.id,
        appointment_id,
    )


@router.post("/api/visits", response_model=VisitResponse, status_code=status.HTTP_201_CREATED)
def create_visit(
    request: CreateVisitRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> VisitResponse:
    return ClinicalService(db).create_visit(request, current_user.id)


@router.get("/api/visits/{visit_id}", response_model=VisitResponse)
def get_visit(
    visit_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> VisitResponse:
    result = ClinicalService(db).get_visit(visit_id, current_user.id)
    AuditService(db).record(
        actor_id=current_user.id,
        event_type="visit.viewed",
        patient_id=result.patient_id,
        object_type="visit",
        object_id=result.id,
        commit=True,
    )
    return result


@router.get(
    "/api/visits/{visit_id}/history",
    response_model=list[VisitHistoryItem],
)
def get_visit_history(
    visit_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> list[VisitHistoryItem]:
    return ClinicalService(db).get_visit_history(visit_id, current_user.id)


@router.post("/api/visits/{visit_id}/status", response_model=VisitResponse)
def transition_visit(
    visit_id: UUID,
    request: VisitTransitionRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> VisitResponse:
    return ClinicalService(db).transition_visit(
        visit_id,
        request.status,
        request.reason,
        current_user.id,
    )


@router.get(
    "/api/visits/{visit_id}/medical-record",
    response_model=MedicalRecordResponse,
)
def get_medical_record(
    visit_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MedicalRecordResponse:
    result = ClinicalService(db).get_medical_record(visit_id, current_user.id)
    AuditService(db).record(
        actor_id=current_user.id,
        event_type="medical_record.viewed",
        patient_id=result.patient_id,
        object_type="medical_record",
        object_id=result.id,
        commit=True,
    )
    return result


@router.put(
    "/api/visits/{visit_id}/medical-record",
    response_model=MedicalRecordResponse,
)
def save_medical_record(
    visit_id: UUID,
    request: SaveMedicalRecordRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MedicalRecordResponse:
    return ClinicalService(db).save_medical_record(
        visit_id,
        request,
        current_user.id,
    )


@router.post(
    "/api/visits/{visit_id}/medical-record/complete",
    response_model=MedicalRecordResponse,
)
def complete_medical_record(
    visit_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MedicalRecordResponse:
    return ClinicalService(db).complete_medical_record(
        visit_id,
        current_user.id,
    )


@router.post(
    "/api/visits/{visit_id}/medical-record/amend",
    response_model=MedicalRecordResponse,
)
def amend_medical_record(
    visit_id: UUID,
    request: SaveMedicalRecordRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MedicalRecordResponse:
    return ClinicalService(db).amend_medical_record(
        visit_id,
        request,
        current_user.id,
    )


@router.get(
    "/api/visits/{visit_id}/vital-signs",
    response_model=list[VitalSignResponse],
)
def list_vital_signs(
    visit_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> list[VitalSignResponse]:
    return ClinicalService(db).list_vital_signs(visit_id, current_user.id)


@router.post(
    "/api/visits/{visit_id}/vital-signs",
    response_model=VitalSignResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_vital_sign(
    visit_id: UUID,
    request: VitalSignRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> VitalSignResponse:
    return ClinicalService(db).add_vital_sign(
        visit_id,
        request,
        current_user.id,
    )


@router.get(
    "/api/patients/{patient_id}/clinical-profile",
    response_model=ClinicalProfileResponse,
)
def get_clinical_profile(
    patient_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> ClinicalProfileResponse:
    result = ClinicalService(db).get_clinical_profile(patient_id)
    AuditService(db).record(
        actor_id=current_user.id,
        event_type="patient.clinical_profile_viewed",
        patient_id=patient_id,
        object_type="patient",
        object_id=patient_id,
        commit=True,
    )
    return result


@router.post(
    "/api/patients/{patient_id}/allergies",
    response_model=ClinicalProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_allergy(
    patient_id: UUID,
    request: AllergyRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> ClinicalProfileResponse:
    return ClinicalService(db).add_allergy(
        patient_id,
        request,
        current_user.id,
    )


@router.put(
    "/api/patients/{patient_id}/clinical-profile/allergy-status",
    response_model=ClinicalProfileResponse,
)
def set_allergy_profile_status(
    patient_id: UUID,
    request: AllergyProfileStatusRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> ClinicalProfileResponse:
    return ClinicalService(db).set_allergy_profile_status(
        patient_id,
        request.status,
        current_user.id,
    )


@router.post(
    "/api/patients/{patient_id}/allergies/{allergy_id}/deactivate",
    response_model=MessageResponse,
)
def deactivate_allergy(
    patient_id: UUID,
    allergy_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    ClinicalService(db).deactivate_allergy(
        patient_id,
        allergy_id,
        current_user.id,
    )
    return MessageResponse(message="Allergy deactivated")


@router.post(
    "/api/patients/{patient_id}/therapies",
    response_model=ClinicalProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_therapy(
    patient_id: UUID,
    request: TherapyRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> ClinicalProfileResponse:
    return ClinicalService(db).add_therapy(
        patient_id,
        request,
        current_user.id,
    )


@router.post(
    "/api/patients/{patient_id}/therapies/{therapy_id}/status",
    response_model=ClinicalProfileResponse,
)
def change_therapy_status(
    patient_id: UUID,
    therapy_id: UUID,
    request: TherapyStatusRequest,
    current_user: Annotated[AuthenticatedUser, Depends(doctor_access)],
    db: Annotated[Session, Depends(get_db)],
) -> ClinicalProfileResponse:
    return ClinicalService(db).change_therapy_status(
        patient_id,
        therapy_id,
        request.status,
        request.end_reason,
        current_user.id,
    )

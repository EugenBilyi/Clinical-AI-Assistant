from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from clinical_ai.core.errors import (
    AuthorizationError,
    NotFoundError,
    ValidationError,
)
from clinical_ai.db.models import MedicalRecord, Patient, User, Visit
from clinical_ai.schemas.clinical import VisitResponse


class ClinicalServiceBase:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _ensure_visit_doctor(self, visit: Visit, actor_id: UUID) -> None:
        if visit.doctor_id != actor_id:
            raise AuthorizationError(
                "Only the assigned doctor can modify this visit"
            )

    def _get_visit(self, visit_id: UUID) -> Visit:
        visit = self.db.get(Visit, visit_id)
        if visit is None:
            raise NotFoundError("Visit not found")
        return visit

    def _get_visit_for_update(self, visit_id: UUID) -> Visit:
        visit = self.db.execute(
            select(Visit).where(Visit.id == visit_id).with_for_update()
        ).scalar_one_or_none()
        if visit is None:
            raise NotFoundError("Visit not found")
        return visit

    def _ensure_patient(self, patient_id: UUID) -> Patient:
        patient = self.db.get(Patient, patient_id)
        if patient is None or not patient.is_active:
            raise NotFoundError("Patient not found")
        return patient

    def _visit_response(self, visit: Visit) -> VisitResponse:
        patient = self.db.get(Patient, visit.patient_id)
        doctor = self.db.get(User, visit.doctor_id)
        if patient is None or doctor is None:
            raise NotFoundError("Visit participant not found")
        return VisitResponse(
            id=visit.id,
            patient_id=visit.patient_id,
            patient_name=f"{patient.first_name} {patient.last_name}",
            doctor_id=visit.doctor_id,
            doctor_name=f"{doctor.first_name} {doctor.last_name}",
            appointment_id=visit.appointment_id,
            status=visit.status,
            started_at=visit.started_at,
            completed_at=visit.completed_at,
            created_at=visit.created_at,
            updated_at=visit.updated_at,
        )

    @staticmethod
    def _validate_complete_record(record: MedicalRecord) -> None:
        required = (
            record.complaints,
            record.anamnesis,
            record.examination,
            record.diagnosis_text,
            record.recommendations,
        )
        if any(value is None or not value.strip() for value in required):
            raise ValidationError(
                "Complaints, anamnesis, examination, diagnosis, and "
                "recommendations are required"
            )

    @staticmethod
    def _validate_therapy_dates(
        start_date: date | None,
        end_date: date | None,
    ) -> None:
        if start_date and end_date and end_date < start_date:
            raise ValidationError("Therapy end date cannot precede start date")

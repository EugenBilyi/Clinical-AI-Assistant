from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select

from clinical_ai.core.errors import ConflictError, NotFoundError, ValidationError
from clinical_ai.db.models import (
    Allergy,
    AllergyProfile,
    Appointment,
    MedicalRecord,
    Therapy,
    Visit,
    VisitClinicalSnapshot,
    VisitStatusHistory,
)
from clinical_ai.schemas.clinical import (
    CreateVisitRequest,
    VisitHistoryItem,
    VisitResponse,
)
from clinical_ai.services.appointments import AppointmentService
from clinical_ai.services.audit import AuditService


class VisitOperations:
    def list_visits(
        self,
        patient_id: UUID | None,
        limit: int,
        offset: int,
        actor_id: UUID,
        appointment_id: UUID | None = None,
    ) -> list[VisitResponse]:
        query = (
            select(Visit)
            .where(Visit.doctor_id == actor_id)
            .order_by(Visit.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        if patient_id is not None:
            query = query.where(Visit.patient_id == patient_id)
        if appointment_id is not None:
            query = query.where(Visit.appointment_id == appointment_id)
        return [self._visit_response(visit) for visit in self.db.scalars(query).all()]

    def get_visit(self, visit_id: UUID, actor_id: UUID | None = None) -> VisitResponse:
        visit = self._get_visit(visit_id)
        if actor_id is not None:
            self._ensure_visit_doctor(visit, actor_id)
        return self._visit_response(visit)

    def get_visit_history(
        self,
        visit_id: UUID,
        actor_id: UUID,
    ) -> list[VisitHistoryItem]:
        self._ensure_visit_doctor(self._get_visit(visit_id), actor_id)
        rows = self.db.scalars(
            select(VisitStatusHistory)
            .where(VisitStatusHistory.visit_id == visit_id)
            .order_by(VisitStatusHistory.created_at)
        ).all()
        return [VisitHistoryItem.model_validate(row) for row in rows]

    def create_visit(
        self,
        request: CreateVisitRequest,
        actor_id: UUID,
    ) -> VisitResponse:
        appointment: Appointment | None = None
        if request.appointment_id is not None:
            appointment = self.db.execute(
                select(Appointment)
                .where(Appointment.id == request.appointment_id)
                .with_for_update()
            ).scalar_one_or_none()
            if appointment is None:
                raise NotFoundError("Appointment not found")
            if appointment.doctor_id != actor_id:
                raise ConflictError(
                    "Only the assigned doctor can start this visit"
                )
            if appointment.status != "arrived":
                raise ConflictError("The appointment must be marked as arrived")
            if self.db.scalar(
                select(Visit.id).where(Visit.appointment_id == appointment.id)
            ):
                raise ConflictError("A visit already exists for this appointment")
            patient_id = appointment.patient_id
            doctor_id = appointment.doctor_id
        else:
            if request.patient_id is None:
                raise ValidationError(
                    "patient_id is required for a visit without an appointment"
                )
            patient_id = request.patient_id
            doctor_id = actor_id

        self._ensure_patient(patient_id)
        visit = Visit(
            patient_id=patient_id,
            doctor_id=doctor_id,
            appointment_id=appointment.id if appointment else None,
            status="in_progress",
            started_at=datetime.now(timezone.utc),
            started_by_id=actor_id,
        )
        self.db.add(visit)
        self.db.flush()
        self.db.add(
            VisitStatusHistory(
                visit_id=visit.id,
                actor_id=actor_id,
                new_status="in_progress",
                reason="Visit started",
            )
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="visit.created",
            patient_id=visit.patient_id,
            object_type="visit",
            object_id=visit.id,
        )
        self.db.commit()
        return self.get_visit(visit.id, actor_id)

    def transition_visit(
        self,
        visit_id: UUID,
        new_status: str,
        reason: str | None,
        actor_id: UUID,
    ) -> VisitResponse:
        visit = self._get_visit_for_update(visit_id)
        self._ensure_visit_doctor(visit, actor_id)
        transitions = {
            "in_progress": {"on_hold", "completed", "discontinued"},
            "on_hold": {"in_progress", "discontinued"},
        }
        if new_status not in transitions.get(visit.status, set()):
            raise ConflictError(
                f"Visit status cannot change from {visit.status} to {new_status}"
            )
        if new_status == "discontinued" and not reason:
            raise ValidationError("A reason is required to discontinue a visit")
        if new_status == "completed":
            self._complete_visit(visit, actor_id)

        visit.status = new_status
        if new_status == "in_progress" and visit.started_at is None:
            visit.started_at = datetime.now(timezone.utc)
            visit.started_by_id = actor_id
        self.db.add(
            VisitStatusHistory(
                visit_id=visit.id,
                actor_id=actor_id,
                new_status=new_status,
                reason=reason,
            )
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="visit.status_changed",
            patient_id=visit.patient_id,
            object_type="visit",
            object_id=visit.id,
            changed_fields=["status"],
        )
        self.db.commit()
        return self.get_visit(visit.id, actor_id)

    def _complete_visit(self, visit: Visit, actor_id: UUID) -> None:
        record = self.db.scalar(
            select(MedicalRecord).where(MedicalRecord.visit_id == visit.id)
        )
        if record is None or record.status != "completed":
            raise ConflictError(
                "Medical record must be completed before completing the visit"
            )
        self._validate_complete_record(record)
        if self.db.scalar(
            select(VisitClinicalSnapshot.id).where(
                VisitClinicalSnapshot.visit_id == visit.id
            )
        ) is None:
            profile = self.db.scalar(
                select(AllergyProfile).where(
                    AllergyProfile.patient_id == visit.patient_id
                )
            )
            allergies = self.db.scalars(
                select(Allergy).where(
                    Allergy.patient_id == visit.patient_id,
                    Allergy.is_active.is_(True),
                )
            ).all()
            therapies = self.db.scalars(
                select(Therapy).where(
                    Therapy.patient_id == visit.patient_id,
                    Therapy.status == "active",
                )
            ).all()
            self.db.add(
                VisitClinicalSnapshot(
                    visit_id=visit.id,
                    allergy_profile_status=profile.status if profile else "unknown",
                    allergies_snapshot=[
                        {
                            "allergen": allergy.allergen,
                            "reaction": allergy.reaction,
                            "duration_years": allergy.duration_years,
                        }
                        for allergy in allergies
                    ],
                    therapies_snapshot=[
                        {
                            "medication_name": therapy.medication_name,
                            "dosage": therapy.dosage,
                            "administration_route": therapy.administration_route,
                            "frequency": therapy.frequency,
                            "status": therapy.status,
                        }
                        for therapy in therapies
                    ],
                    captured_by_id=actor_id,
                )
            )
        visit.completed_at = datetime.now(timezone.utc)
        visit.completed_by_id = actor_id
        if visit.appointment_id is not None:
            AppointmentService(self.db).mark_fulfilled(
                visit.appointment_id,
                actor_id,
            )

from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import literal_column, select
from sqlalchemy.orm import Session

from clinical_ai.core.errors import ConflictError, NotFoundError, ValidationError
from clinical_ai.db.models import (
    Appointment,
    AppointmentHistory,
    Patient,
    Role,
    User,
    Visit,
)
from clinical_ai.schemas.appointments import (
    AppointmentHistoryItem,
    AppointmentResponse,
    CreateAppointmentRequest,
    UpdateAppointmentRequest,
)
from clinical_ai.services.audit import AuditService

ACTIVE_APPOINTMENT_STATUSES = ("planned", "arrived")


class AppointmentService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_appointments(
        self,
        *,
        patient_id: UUID | None,
        doctor_id: UUID | None,
        limit: int,
        offset: int,
    ) -> list[AppointmentResponse]:
        query = (
            select(Appointment)
            .where(
                Appointment.status.notin_(("cancelled", "no_show"))
            )
            .order_by(Appointment.start_at)
            .limit(limit)
            .offset(offset)
        )
        if patient_id is not None:
            query = query.where(Appointment.patient_id == patient_id)
        if doctor_id is not None:
            query = query.where(Appointment.doctor_id == doctor_id)
        appointments = self.db.scalars(query).all()
        return [self._to_response(appointment) for appointment in appointments]

    def get_appointment(self, appointment_id: UUID) -> AppointmentResponse:
        return self._to_response(self._get_appointment(appointment_id))

    def get_history(self, appointment_id: UUID) -> list[AppointmentHistoryItem]:
        self._get_appointment(appointment_id)
        rows = self.db.scalars(
            select(AppointmentHistory)
            .where(AppointmentHistory.appointment_id == appointment_id)
            .order_by(AppointmentHistory.created_at)
        ).all()
        return [AppointmentHistoryItem.model_validate(row) for row in rows]

    def create_appointment(
        self,
        request: CreateAppointmentRequest,
        actor_id: UUID,
    ) -> AppointmentResponse:
        self._ensure_patient(request.patient_id)
        self._ensure_doctor(request.doctor_id)
        self._ensure_available(
            doctor_id=request.doctor_id,
            start_at=self._normalize_utc(request.start_at),
            duration=request.duration_minutes,
        )

        appointment = Appointment(
            patient_id=request.patient_id,
            doctor_id=request.doctor_id,
            created_by_id=actor_id,
            start_at=self._normalize_utc(request.start_at),
            duration_minutes=request.duration_minutes,
            reason=request.reason.strip(),
        )
        self.db.add(appointment)
        self.db.flush()
        self.db.add(
            AppointmentHistory(
                appointment_id=appointment.id,
                actor_id=actor_id,
                action="created",
                new_value="planned",
                reason=request.reason.strip(),
            )
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="appointment.created",
            patient_id=appointment.patient_id,
            object_type="appointment",
            object_id=appointment.id,
            changed_fields=["patient_id", "doctor_id", "start_at", "reason"],
        )
        self.db.commit()
        return self.get_appointment(appointment.id)

    def update_appointment(
        self,
        appointment_id: UUID,
        request: UpdateAppointmentRequest,
        actor_id: UUID,
    ) -> AppointmentResponse:
        appointment = self.db.execute(
            select(Appointment)
            .where(Appointment.id == appointment_id)
            .with_for_update()
        ).scalar_one_or_none()
        if appointment is None:
            raise NotFoundError("Appointment not found")
        if appointment.status in ("fulfilled", "cancelled", "no_show"):
            raise ConflictError("A closed appointment cannot be rescheduled")

        changes = request.model_dump(
            exclude_unset=True,
            exclude={"change_reason"},
        )
        schedule_changed = any(
            field in changes for field in ("doctor_id", "start_at", "duration_minutes")
        )
        if schedule_changed and not request.change_reason:
            raise ValidationError("A reason is required when rescheduling")

        next_doctor_id = request.doctor_id or appointment.doctor_id
        next_start = (
            self._normalize_utc(request.start_at)
            if request.start_at
            else appointment.start_at
        )
        next_duration = request.duration_minutes or appointment.duration_minutes
        if request.start_at is not None and next_start <= datetime.now(timezone.utc):
            raise ValidationError("Appointment time must be in the future")
        self._ensure_doctor(next_doctor_id)
        if schedule_changed:
            self._ensure_available(
                doctor_id=next_doctor_id,
                start_at=next_start,
                duration=next_duration,
                excluding_id=appointment.id,
            )

        for field_name, new_value in changes.items():
            stored_value = getattr(appointment, field_name)
            normalized_value = (
                self._normalize_utc(new_value)
                if field_name == "start_at" and new_value is not None
                else new_value
            )
            if stored_value == normalized_value:
                continue
            self.db.add(
                AppointmentHistory(
                    appointment_id=appointment.id,
                    actor_id=actor_id,
                    action="updated",
                    field_name=field_name,
                    old_value=str(stored_value),
                    new_value=str(normalized_value),
                    reason=request.change_reason,
                )
            )
            setattr(appointment, field_name, normalized_value)

        if changes:
            AuditService(self.db).record(
                actor_id=actor_id,
                event_type="appointment.updated",
                patient_id=appointment.patient_id,
                object_type="appointment",
                object_id=appointment.id,
                changed_fields=sorted(changes),
            )
        self.db.commit()
        return self.get_appointment(appointment.id)

    def change_status(
        self,
        appointment_id: UUID,
        new_status: str,
        reason: str | None,
        actor_id: UUID,
    ) -> AppointmentResponse:
        appointment = self.db.execute(
            select(Appointment)
            .where(Appointment.id == appointment_id)
            .with_for_update()
        ).scalar_one_or_none()
        if appointment is None:
            raise NotFoundError("Appointment not found")
        if new_status == "cancelled" and self.db.scalar(
            select(Visit.id).where(
                Visit.appointment_id == appointment.id,
                Visit.status.in_(("planned", "in_progress", "on_hold")),
            )
        ):
            raise ConflictError(
                "Discontinue the active visit before cancelling its appointment"
            )
        transitions = {
            "planned": {"arrived", "cancelled", "no_show"},
            "arrived": {"cancelled"},
        }
        if new_status not in transitions.get(appointment.status, set()):
            raise ConflictError(
                f"Appointment status cannot change from "
                f"{appointment.status} to {new_status}"
            )
        if new_status in {"cancelled", "no_show"} and not reason:
            raise ValidationError(f"A reason is required for {new_status}")

        old_status = appointment.status
        appointment.status = new_status
        self.db.add(
            AppointmentHistory(
                appointment_id=appointment.id,
                actor_id=actor_id,
                action="status_changed",
                field_name="status",
                old_value=old_status,
                new_value=new_status,
                reason=reason,
            )
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="appointment.status_changed",
            patient_id=appointment.patient_id,
            object_type="appointment",
            object_id=appointment.id,
            changed_fields=["status"],
        )
        self.db.commit()
        return self.get_appointment(appointment.id)

    def mark_fulfilled(
        self,
        appointment_id: UUID,
        actor_id: UUID,
    ) -> Appointment:
        appointment = self._get_appointment(appointment_id)
        if appointment.status != "arrived":
            raise ConflictError("Only an arrived appointment can be fulfilled")
        old_status = appointment.status
        appointment.status = "fulfilled"
        self.db.add(
            AppointmentHistory(
                appointment_id=appointment.id,
                actor_id=actor_id,
                action="status_changed",
                field_name="status",
                old_value=old_status,
                new_value="fulfilled",
                reason="Visit completed",
            )
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="appointment.status_changed",
            patient_id=appointment.patient_id,
            object_type="appointment",
            object_id=appointment.id,
            changed_fields=["status"],
        )
        return appointment

    def _ensure_available(
        self,
        *,
        doctor_id: UUID,
        start_at,
        duration: int,
        excluding_id: UUID | None = None,
    ) -> None:
        self.db.scalar(
            select(User.id)
            .where(User.id == doctor_id)
            .with_for_update()
        )
        end_at = start_at + timedelta(minutes=duration)
        query = select(Appointment.id).where(
            Appointment.doctor_id == doctor_id,
            Appointment.status.in_(ACTIVE_APPOINTMENT_STATUSES),
            Appointment.start_at < end_at,
            Appointment.start_at
            + Appointment.duration_minutes * literal_column("INTERVAL '1 minute'")
            > start_at,
        )
        if excluding_id is not None:
            query = query.where(Appointment.id != excluding_id)
        if self.db.scalar(query) is not None:
            raise ConflictError("This doctor already has an overlapping appointment")

    def _ensure_patient(self, patient_id: UUID) -> Patient:
        patient = self.db.scalar(
            select(Patient).where(Patient.id == patient_id, Patient.is_active.is_(True))
        )
        if patient is None:
            raise NotFoundError("Patient not found")
        return patient

    def _ensure_doctor(self, doctor_id: UUID) -> User:
        doctor = self.db.scalar(
            select(User)
            .join(Role, Role.id == User.role_id)
            .where(
                User.id == doctor_id,
                User.is_active.is_(True),
                Role.code == "doctor",
            )
        )
        if doctor is None:
            raise ValidationError("Selected user is not an active doctor")
        return doctor

    def _get_appointment(self, appointment_id: UUID) -> Appointment:
        appointment = self.db.get(Appointment, appointment_id)
        if appointment is None:
            raise NotFoundError("Appointment not found")
        return appointment

    def _to_response(self, appointment: Appointment) -> AppointmentResponse:
        patient = self._ensure_patient(appointment.patient_id)
        doctor = self.db.get(User, appointment.doctor_id)
        if doctor is None:
            raise NotFoundError("Appointment doctor not found")
        return AppointmentResponse(
            id=appointment.id,
            patient_id=appointment.patient_id,
            patient_name=f"{patient.first_name} {patient.last_name}",
            doctor_id=appointment.doctor_id,
            doctor_name=f"{doctor.first_name} {doctor.last_name}",
            start_at=appointment.start_at,
            duration_minutes=appointment.duration_minutes,
            reason=appointment.reason,
            status=appointment.status,
            created_at=appointment.created_at,
            updated_at=appointment.updated_at,
        )

    @staticmethod
    def _normalize_utc(value) -> object:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

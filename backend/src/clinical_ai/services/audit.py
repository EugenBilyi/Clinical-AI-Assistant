from datetime import datetime
from uuid import UUID

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session, aliased

from clinical_ai.db.models import AuditEvent, Patient, User
from clinical_ai.schemas.audit import AuditEventResponse

EVENT_TYPES = frozenset({
    "user.login", "user.logout", "user.password_changed", "user.profile_updated",
    "user.created", "user.updated", "user.deactivated", "user.password_reset",
    "patient.created", "patient.viewed", "patient.updated", "patient.address_updated",
    "patient.emergency_contact_added", "patient.emergency_contact_deactivated",
    "patient.deactivated", "patient.clinical_profile_viewed",
    "appointment.created", "appointment.updated", "appointment.status_changed",
    "visit.created", "visit.viewed", "visit.status_changed",
    "medical_record.viewed", "medical_record.saved", "medical_record.completed",
    "medical_record.amended", "vital_signs.created", "allergy.added",
    "allergy.deactivated", "allergy_profile.updated", "therapy.added",
    "therapy.status_changed",
})


class AuditService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def record(
        self,
        *,
        actor_id: UUID | None,
        event_type: str,
        patient_id: UUID | None = None,
        object_type: str | None = None,
        object_id: UUID | None = None,
        changed_fields: dict | list | None = None,
        commit: bool = False,
    ) -> None:
        self.db.add(
            AuditEvent(
                actor_id=actor_id,
                event_type=event_type,
                patient_id=patient_id,
                object_type=object_type,
                object_id=object_id,
                changed_fields=changed_fields,
            )
        )
        if commit:
            self.db.commit()

    def list_events(
        self,
        *,
        actor_id: UUID | None,
        patient_id: UUID | None,
        object_type: str | None,
        object_id: UUID | None,
        event_type: str | None,
        created_from: datetime | None,
        created_to: datetime | None,
        limit: int,
        offset: int,
        actor_search: str | None = None,
        patient_search: str | None = None,
    ) -> list[AuditEventResponse]:
        target_user = aliased(User)
        query = (
            select(AuditEvent, User, Patient, target_user)
            .outerjoin(User, User.id == AuditEvent.actor_id)
            .outerjoin(Patient, Patient.id == AuditEvent.patient_id)
            .outerjoin(
                target_user,
                (AuditEvent.object_type == "user")
                & (target_user.id == AuditEvent.object_id),
            )
            .order_by(AuditEvent.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        if actor_id is not None:
            query = query.where(AuditEvent.actor_id == actor_id)
        if actor_search:
            for term in actor_search.split():
                pattern = f"%{self._escape_search(term)}%"
                query = query.where(or_(
                    func.unaccent(func.concat_ws(
                        " ", User.first_name, User.last_name, User.display_name,
                    )).ilike(func.unaccent(pattern), escape="\\"),
                    User.email.ilike(pattern, escape="\\"),
                    cast(AuditEvent.actor_id, String).ilike(pattern, escape="\\"),
                ))
        if patient_id is not None:
            query = query.where(AuditEvent.patient_id == patient_id)
        if patient_search:
            for term in patient_search.split():
                pattern = f"%{self._escape_search(term)}%"
                query = query.where(or_(
                    func.unaccent(func.concat_ws(
                        " ", Patient.first_name, Patient.last_name,
                    )).ilike(func.unaccent(pattern), escape="\\"),
                    cast(AuditEvent.patient_id, String).ilike(pattern, escape="\\"),
                ))
        if object_type is not None:
            query = query.where(AuditEvent.object_type == object_type)
        if object_id is not None:
            query = query.where(AuditEvent.object_id == object_id)
        if event_type is not None:
            query = query.where(AuditEvent.event_type == event_type)
        if created_from is not None:
            query = query.where(AuditEvent.created_at >= created_from)
        if created_to is not None:
            query = query.where(AuditEvent.created_at <= created_to)

        return [
            AuditEventResponse(
                **event.__dict__,
                actor_email=actor.email if actor else None,
                actor_name=f"{actor.first_name} {actor.last_name}" if actor else None,
                patient_name=f"{patient.first_name} {patient.last_name}" if patient else None,
                object_name=(
                    f"{target.first_name} {target.last_name} ({target.email})"
                    if target else None
                ),
            )
            for event, actor, patient, target in self.db.execute(query).all()
        ]

    def list_event_types(self) -> list[str]:
        recorded = self.db.scalars(select(AuditEvent.event_type).distinct()).all()
        return sorted(EVENT_TYPES.union(recorded))

    @staticmethod
    def _escape_search(value: str) -> str:
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

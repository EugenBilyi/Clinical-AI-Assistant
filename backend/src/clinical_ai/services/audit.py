from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from clinical_ai.db.models import AuditEvent, User
from clinical_ai.schemas.audit import AuditEventResponse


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
    ) -> list[AuditEventResponse]:
        query = (
            select(AuditEvent, User.email)
            .outerjoin(User, User.id == AuditEvent.actor_id)
            .order_by(AuditEvent.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        if actor_id is not None:
            query = query.where(AuditEvent.actor_id == actor_id)
        if patient_id is not None:
            query = query.where(AuditEvent.patient_id == patient_id)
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
                actor_email=actor_email,
            )
            for event, actor_email in self.db.execute(query).all()
        ]

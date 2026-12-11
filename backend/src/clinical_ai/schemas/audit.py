from datetime import datetime
from uuid import UUID

from clinical_ai.schemas.common import ApiModel


class AuditEventResponse(ApiModel):
    id: UUID
    actor_id: UUID | None
    actor_email: str | None
    actor_name: str | None
    event_type: str
    patient_id: UUID | None
    patient_name: str | None
    object_type: str | None
    object_id: UUID | None
    object_name: str | None
    changed_fields: dict | list | None
    created_at: datetime

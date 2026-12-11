from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser, require_roles
from clinical_ai.core.database import get_db
from clinical_ai.schemas.audit import AuditEventResponse
from clinical_ai.services.audit import AuditService

router = APIRouter(prefix="/api/audit", tags=["audit"])
admin_access = require_roles("administrator")


@router.get("", response_model=list[AuditEventResponse])
def list_audit_events(
    _current_user: Annotated[AuthenticatedUser, Depends(admin_access)],
    db: Annotated[Session, Depends(get_db)],
    actor_id: UUID | None = None,
    patient_id: UUID | None = None,
    object_type: str | None = None,
    object_id: UUID | None = None,
    event_type: str | None = None,
    created_from: datetime | None = None,
    created_to: datetime | None = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
    actor_search: Annotated[str | None, Query(max_length=200)] = None,
    patient_search: Annotated[str | None, Query(max_length=200)] = None,
) -> list[AuditEventResponse]:
    return AuditService(db).list_events(
        actor_id=actor_id,
        patient_id=patient_id,
        object_type=object_type,
        object_id=object_id,
        event_type=event_type,
        created_from=created_from,
        created_to=created_to,
        limit=limit,
        offset=offset,
        actor_search=actor_search,
        patient_search=patient_search,
    )


@router.get("/event-types", response_model=list[str])
def list_audit_event_types(
    _current_user: Annotated[AuthenticatedUser, Depends(admin_access)],
    db: Annotated[Session, Depends(get_db)],
) -> list[str]:
    return AuditService(db).list_event_types()

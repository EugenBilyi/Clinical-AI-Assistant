from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser, require_roles
from clinical_ai.core.database import get_db
from clinical_ai.schemas.auth import MessageResponse
from clinical_ai.schemas.users import (
    CreateUserRequest,
    ResetPasswordRequest,
    RoleResponse,
    UpdateUserRequest,
    UserListItem,
)
from clinical_ai.services.users import UserService

router = APIRouter(prefix="/api/users", tags=["users"])
admin_required = require_roles("administrator")
scheduling_required = require_roles("registrar", "doctor")


@router.get("/roles", response_model=list[RoleResponse])
def list_roles(
    _current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
) -> list[RoleResponse]:
    return UserService(db).list_roles()


@router.get("/doctors", response_model=list[UserListItem])
def list_doctors(
    _current_user: Annotated[AuthenticatedUser, Depends(scheduling_required)],
    db: Annotated[Session, Depends(get_db)],
) -> list[UserListItem]:
    return UserService(db).list_doctors()


@router.get("", response_model=list[UserListItem])
def list_users(
    _current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
    active_only: bool = True,
    role_code: Literal["registrar", "doctor", "administrator"] | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[UserListItem]:
    return UserService(db).list_users(
        active_only=active_only,
        role_code=role_code,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=UserListItem, status_code=status.HTTP_201_CREATED)
def create_user(
    request: CreateUserRequest,
    current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
) -> UserListItem:
    return UserService(db).create_user(request, current_user.id)


@router.patch("/{user_id}", response_model=UserListItem)
def update_user(
    user_id: UUID,
    request: UpdateUserRequest,
    current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
) -> UserListItem:
    return UserService(db).update_user(user_id, request, current_user.id)


@router.post("/{user_id}/deactivate", response_model=MessageResponse)
def deactivate_user(
    user_id: UUID,
    current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    UserService(db).deactivate_user(user_id, current_user.id)
    return MessageResponse(message="User deactivated")


@router.post("/{user_id}/reset-password", response_model=MessageResponse)
def reset_password(
    user_id: UUID,
    request: ResetPasswordRequest,
    current_user: Annotated[AuthenticatedUser, Depends(admin_required)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    UserService(db).reset_password(
        user_id,
        request.temporary_password,
        current_user.id,
    )
    return MessageResponse(message="Temporary password set")

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Response
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import (
    AuthenticatedUser,
    get_authenticated_user,
)
from clinical_ai.core.database import get_db
from clinical_ai.core.settings import settings
from clinical_ai.schemas.auth import (
    LoginRequest,
    MessageResponse,
    PasswordChangeRequest,
    UpdateProfileRequest,
)
from clinical_ai.schemas.common import UserResponse
from clinical_ai.services.auth import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=UserResponse)
def login(
    request: LoginRequest,
    response: Response,
    db: Annotated[Session, Depends(get_db)],
) -> UserResponse:
    token, user, role_code = AuthService(db).login(
        request.email,
        request.password,
    )
    response.set_cookie(
        settings.session_cookie_name,
        token,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
    )
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        display_name=user.display_name,
        date_format=user.date_format,
        role_code=role_code,
        is_active=user.is_active,
        must_change_password=user.must_change_password,
        created_at=user.created_at,
    )


@router.post("/logout", response_model=MessageResponse)
def logout(
    response: Response,
    current_user: Annotated[AuthenticatedUser, Depends(get_authenticated_user)],
    db: Annotated[Session, Depends(get_db)],
    session_token: Annotated[
        str | None,
        Cookie(alias=settings.session_cookie_name),
    ] = None,
) -> MessageResponse:
    if session_token is not None:
        AuthService(db).logout(session_token, current_user.id)
    response.delete_cookie(settings.session_cookie_name)
    return MessageResponse(message="Logged out")


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: Annotated[AuthenticatedUser, Depends(get_authenticated_user)],
    db: Annotated[Session, Depends(get_db)],
) -> UserResponse:
    from clinical_ai.db.models import User

    user = db.get(User, current_user.id)
    if user is None:
        raise RuntimeError("Authenticated user record is missing")
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        display_name=user.display_name,
        date_format=user.date_format,
        role_code=current_user.role_code,
        is_active=user.is_active,
        must_change_password=user.must_change_password,
        created_at=user.created_at,
    )


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    request: PasswordChangeRequest,
    response: Response,
    current_user: Annotated[AuthenticatedUser, Depends(get_authenticated_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MessageResponse:
    AuthService(db).change_password(
        current_user,
        request.current_password,
        request.new_password,
    )
    response.delete_cookie(settings.session_cookie_name)
    return MessageResponse(message="Password changed; please log in again")


@router.patch("/profile", response_model=UserResponse)
def update_profile(
    request: UpdateProfileRequest,
    current_user: Annotated[AuthenticatedUser, Depends(get_authenticated_user)],
    db: Annotated[Session, Depends(get_db)],
) -> UserResponse:
    user = AuthService(db).update_profile(
        current_user.id,
        request.display_name,
        request.date_format,
    )
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        display_name=user.display_name,
        date_format=user.date_format,
        role_code=current_user.role_code,
        is_active=user.is_active,
        must_change_password=user.must_change_password,
        created_at=user.created_at,
    )

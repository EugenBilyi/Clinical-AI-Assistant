from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Cookie, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from clinical_ai.core.database import get_db
from clinical_ai.core.errors import AuthenticationError, AuthorizationError
from clinical_ai.core.security import hash_session_token
from clinical_ai.core.settings import settings
from clinical_ai.db.models import Role, User, UserSession


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: str
    first_name: str
    last_name: str
    display_name: str | None
    role_code: str
    must_change_password: bool


def get_authenticated_user(
    db: Annotated[Session, Depends(get_db)],
    session_token: Annotated[
        str | None,
        Cookie(alias=settings.session_cookie_name),
    ] = None,
) -> AuthenticatedUser:
    if session_token is None:
        raise AuthenticationError("Authentication required")

    row = db.execute(
        select(User, Role.code, UserSession.id)
        .join(Role, Role.id == User.role_id)
        .join(UserSession, UserSession.user_id == User.id)
        .where(
            UserSession.token_hash == hash_session_token(session_token),
            UserSession.revoked_at.is_(None),
            User.is_active.is_(True),
        )
    ).first()

    if row is None:
        raise AuthenticationError("Authentication required")

    user, role_code, _session_id = row
    return AuthenticatedUser(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        display_name=user.display_name,
        role_code=role_code,
        must_change_password=user.must_change_password,
    )


def require_roles(*role_codes: str):
    def dependency(
        current_user: Annotated[
            AuthenticatedUser,
            Depends(get_authenticated_user),
        ],
    ) -> AuthenticatedUser:
        if current_user.must_change_password:
            raise AuthorizationError("Password change required")
        if current_user.role_code not in role_codes:
            raise AuthorizationError("You do not have permission for this action")
        return current_user

    return dependency

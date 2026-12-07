from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from clinical_ai.api.dependencies.auth import AuthenticatedUser
from clinical_ai.core.errors import AuthenticationError, ValidationError
from clinical_ai.core.security import (
    generate_session_token,
    hash_password,
    hash_session_token,
    validate_password,
    verify_password,
)
from clinical_ai.db.models import Role, User, UserSession
from clinical_ai.services.audit import AuditService


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def login(self, email: str, password: str) -> tuple[str, User, str]:
        row = self.db.execute(
            select(User, Role.code)
            .join(Role, Role.id == User.role_id)
            .where(User.email == email.lower(), User.is_active.is_(True))
        ).first()
        if row is None:
            raise AuthenticationError("Invalid email or password")

        user, role_code = row
        verify_password(user.password_hash, password)
        token = generate_session_token()
        self.db.add(
            UserSession(
                user_id=user.id,
                token_hash=hash_session_token(token),
            )
        )
        AuditService(self.db).record(
            actor_id=user.id,
            event_type="user.login",
            object_type="user",
            object_id=user.id,
        )
        self.db.commit()
        return token, user, role_code

    def logout(self, session_token: str, actor_id: UUID) -> None:
        session = self.db.execute(
            select(UserSession).where(
                UserSession.token_hash == hash_session_token(session_token),
                UserSession.revoked_at.is_(None),
            )
        ).scalar_one_or_none()
        if session is not None:
            session.revoked_at = datetime.now(timezone.utc)
            session.revoked_by_id = actor_id
            AuditService(self.db).record(
                actor_id=actor_id,
                event_type="user.logout",
                object_type="user",
                object_id=actor_id,
            )
            self.db.commit()

    def change_password(
        self,
        user: AuthenticatedUser,
        current_password: str,
        new_password: str,
    ) -> None:
        if new_password == current_password:
            raise ValidationError("New password must differ from the current password")
        validate_password(new_password)

        stored_user = self.db.get(User, user.id)
        if stored_user is None or not stored_user.is_active:
            raise AuthenticationError("Authentication required")
        verify_password(stored_user.password_hash, current_password)

        stored_user.password_hash = hash_password(new_password)
        stored_user.must_change_password = False
        self.db.execute(
            update(UserSession)
            .where(
                UserSession.user_id == stored_user.id,
                UserSession.revoked_at.is_(None),
            )
            .values(
                revoked_at=datetime.now(timezone.utc),
                revoked_by_id=stored_user.id,
            )
        )
        AuditService(self.db).record(
            actor_id=stored_user.id,
            event_type="user.password_changed",
            object_type="user",
            object_id=stored_user.id,
        )
        self.db.commit()

    def update_profile(
        self,
        user_id: UUID,
        display_name: str,
        date_format: str | None,
    ) -> User:
        user = self.db.get(User, user_id)
        if user is None or not user.is_active:
            raise AuthenticationError("Authentication required")
        normalized = display_name.strip()
        if not 1 <= len(normalized) <= 30:
            raise ValidationError("Display name must contain 1 to 30 characters")
        user.display_name = normalized
        changed_fields = ["display_name"]
        if date_format is not None:
            user.date_format = date_format
            changed_fields.append("date_format")
        AuditService(self.db).record(
            actor_id=user.id,
            event_type="user.profile_updated",
            object_type="user",
            object_id=user.id,
            changed_fields=changed_fields,
        )
        self.db.commit()
        self.db.refresh(user)
        return user

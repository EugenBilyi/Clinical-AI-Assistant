from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from clinical_ai.core.errors import ConflictError, NotFoundError, ValidationError
from clinical_ai.core.security import hash_password, validate_password
from clinical_ai.db.models import Role, User, UserSession
from clinical_ai.schemas.users import (
    CreateUserRequest,
    RoleResponse,
    UpdateUserRequest,
    UserListItem,
)
from clinical_ai.services.audit import AuditService


class UserService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_roles(self) -> list[RoleResponse]:
        rows = self.db.scalars(select(Role).order_by(Role.code)).all()
        return [RoleResponse.model_validate(role) for role in rows]

    def list_users(
        self,
        *,
        active_only: bool,
        role_code: str | None,
        limit: int,
        offset: int,
    ) -> list[UserListItem]:
        query = (
            select(User, Role.code)
            .join(Role, Role.id == User.role_id)
            .order_by(User.last_name, User.first_name)
            .limit(limit)
            .offset(offset)
        )
        if active_only:
            query = query.where(User.is_active.is_(True))
        if role_code is not None:
            query = query.where(Role.code == role_code)

        return [
            UserListItem(
                id=user.id,
                email=user.email,
                first_name=user.first_name,
                last_name=user.last_name,
                role_code=code,
                is_active=user.is_active,
                must_change_password=user.must_change_password,
            )
            for user, code in self.db.execute(query).all()
        ]

    def list_doctors(self) -> list[UserListItem]:
        rows = self.db.execute(
            select(User, Role.code)
            .join(Role, Role.id == User.role_id)
            .where(
                Role.code == "doctor",
                User.is_active.is_(True),
            )
            .order_by(User.last_name, User.first_name)
        ).all()
        return [self._to_list_item(user, code) for user, code in rows]

    def create_user(
        self,
        request: CreateUserRequest,
        actor_id: UUID,
    ) -> UserListItem:
        email = request.email.lower()
        existing = self.db.scalar(
            select(func.count())
            .select_from(User)
            .where(func.lower(User.email) == email, User.is_active.is_(True))
        )
        if existing:
            raise ConflictError("An active user already has this email")

        role = self._get_role(request.role_code)
        validate_password(request.temporary_password)
        user = User(
            email=email,
            password_hash=hash_password(request.temporary_password),
            first_name=request.first_name.strip(),
            last_name=request.last_name.strip(),
            role_id=role.id,
            is_active=True,
            must_change_password=True,
        )
        self.db.add(user)
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="user.created",
            object_type="user",
            object_id=user.id,
            changed_fields=["email", "first_name", "last_name", "role_code"],
        )
        self.db.commit()
        self.db.refresh(user)
        return self._to_list_item(user, role.code)

    def update_user(
        self,
        user_id: UUID,
        request: UpdateUserRequest,
        actor_id: UUID,
    ) -> UserListItem:
        user = self._get_user(user_id)
        if request.first_name is not None:
            user.first_name = request.first_name.strip()
        if request.last_name is not None:
            user.last_name = request.last_name.strip()

        role_code: str
        if request.role_code is not None:
            role = self._get_role(request.role_code)
            user.role_id = role.id
            role_code = role.code
        else:
            role_code = self.db.scalar(select(Role.code).where(Role.id == user.role_id))

        if user.id == actor_id and role_code != "administrator":
            raise ValidationError("An administrator cannot remove their own role")

        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="user.updated",
            object_type="user",
            object_id=user.id,
            changed_fields=sorted(request.model_fields_set),
        )
        self.db.commit()
        self.db.refresh(user)
        return self._to_list_item(user, role_code)

    def deactivate_user(self, user_id: UUID, actor_id: UUID) -> None:
        if user_id == actor_id:
            raise ValidationError("An administrator cannot deactivate their own account")
        user = self._get_user(user_id)
        user.is_active = False
        user.deactivated_at = datetime.now(timezone.utc)
        user.deactivated_by_id = actor_id
        self._revoke_sessions(user.id, actor_id)
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="user.deactivated",
            object_type="user",
            object_id=user.id,
        )
        self.db.commit()

    def reset_password(
        self,
        user_id: UUID,
        temporary_password: str,
        actor_id: UUID,
    ) -> None:
        validate_password(temporary_password)
        user = self._get_user(user_id)
        if not user.is_active:
            raise ConflictError("Cannot reset the password of an inactive user")
        user.password_hash = hash_password(temporary_password)
        user.must_change_password = True
        self._revoke_sessions(user.id, actor_id)
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="user.password_reset",
            object_type="user",
            object_id=user.id,
        )
        self.db.commit()

    def _revoke_sessions(self, user_id: UUID, actor_id: UUID) -> None:
        self.db.execute(
            update(UserSession)
            .where(
                UserSession.user_id == user_id,
                UserSession.revoked_at.is_(None),
            )
            .values(
                revoked_at=datetime.now(timezone.utc),
                revoked_by_id=actor_id,
            )
        )

    def _get_user(self, user_id: UUID) -> User:
        user = self.db.get(User, user_id)
        if user is None:
            raise NotFoundError("User not found")
        return user

    def _get_role(self, role_code: str) -> Role:
        role = self.db.scalar(select(Role).where(Role.code == role_code))
        if role is None:
            raise ValidationError("Unknown role")
        return role

    @staticmethod
    def _to_list_item(user: User, role_code: str) -> UserListItem:
        return UserListItem(
            id=user.id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            role_code=role_code,
            is_active=user.is_active,
            must_change_password=user.must_change_password,
        )

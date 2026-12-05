from typing import Literal
from uuid import UUID

from pydantic import EmailStr, Field

from clinical_ai.schemas.common import ApiModel

RoleCode = Literal["registrar", "doctor", "administrator"]


class RoleResponse(ApiModel):
    id: UUID
    code: RoleCode
    name_en: str


class CreateUserRequest(ApiModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role_code: RoleCode
    temporary_password: str = Field(min_length=8)


class UpdateUserRequest(ApiModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    role_code: RoleCode | None = None


class ResetPasswordRequest(ApiModel):
    temporary_password: str = Field(min_length=8)


class UserListItem(ApiModel):
    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    role_code: RoleCode
    is_active: bool
    must_change_password: bool


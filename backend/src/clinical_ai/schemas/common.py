from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ApiModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserResponse(ApiModel):
    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    display_name: str | None
    date_format: str
    role_code: str
    is_active: bool
    must_change_password: bool
    created_at: datetime


class ErrorResponse(ApiModel):
    code: str
    message: str


class Pagination(ApiModel):
    limit: int = Field(default=50, ge=1, le=200)
    offset: int = Field(default=0, ge=0)


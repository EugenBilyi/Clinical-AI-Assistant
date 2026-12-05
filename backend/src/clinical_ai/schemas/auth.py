from pydantic import EmailStr, Field

from clinical_ai.schemas.common import ApiModel


class LoginRequest(ApiModel):
    email: EmailStr
    password: str = Field(min_length=1)


class PasswordChangeRequest(ApiModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8)


class UpdateProfileRequest(ApiModel):
    display_name: str = Field(min_length=1, max_length=30)


class MessageResponse(ApiModel):
    message: str

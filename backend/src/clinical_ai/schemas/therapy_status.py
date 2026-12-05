from typing import Literal

from pydantic import Field

from clinical_ai.schemas.common import ApiModel


class TherapyStatusRequest(ApiModel):
    status: Literal["completed", "cancelled"]
    end_reason: str | None = Field(default=None, max_length=1000)

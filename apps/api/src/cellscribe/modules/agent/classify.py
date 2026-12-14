import json
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from cellscribe.core.db.values import EMAIL_TYPES

CLASSIFY_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "email_type": {"type": "string", "enum": list(EMAIL_TYPES)},
        "confidence_pct": {"type": "integer"},
    },
    "required": ["email_type", "confidence_pct"],
}


class Classification(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    email_type: str
    confidence_pct: int = Field(ge=0, le=100)

    @field_validator("email_type")
    @classmethod
    def _known(cls, value: str) -> str:
        if value not in EMAIL_TYPES:
            raise ValueError("unknown email type")
        return value


def parse_classification(raw: str | None) -> Classification:
    try:
        return Classification.model_validate(json.loads(raw or ""))
    except (ValueError, ValidationError):
        return Classification(email_type="unknown", confidence_pct=0)


# Reads the model's answer to "which type is this email" and refuses anything outside the known types.

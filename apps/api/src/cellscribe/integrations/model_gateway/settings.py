import json
import os
from collections.abc import Mapping
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

MODE = "CELLSCRIBE_MODEL_MODE"
PRIMARY = "CELLSCRIBE_MODEL_PRIMARY"
API_KEY = "CELLSCRIBE_MODEL_API_KEY"
PRICES = "CELLSCRIBE_MODEL_PRICES"
RECORDINGS = "CELLSCRIBE_MODEL_RECORDINGS"
CURRENCY = "CELLSCRIBE_AI_CURRENCY"
DAILY_BUDGET = "CELLSCRIBE_AI_DAILY_BUDGET"
EMBEDDING = "CELLSCRIBE_MODEL_EMBEDDING"
TRAINING_EXCLUDED = "CELLSCRIBE_MODEL_TRAINING_EXCLUDED"
REGIONS = "CELLSCRIBE_MODEL_REGIONS"
ENDPOINT = "CELLSCRIBE_MODEL_ENDPOINT"
SECONDARY = "CELLSCRIBE_MODEL_SECONDARY"
SECONDARY_MODE = "CELLSCRIBE_MODEL_SECONDARY_MODE"
SECONDARY_ENDPOINT = "CELLSCRIBE_MODEL_SECONDARY_ENDPOINT"
SECONDARY_API_KEY = "CELLSCRIBE_MODEL_SECONDARY_API_KEY"
SECONDARY_REGIONS = "CELLSCRIBE_MODEL_SECONDARY_REGIONS"
SECONDARY_TRAINING_EXCLUDED = "CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED"
AIRGAPPED = "CELLSCRIBE_MODEL_AIRGAPPED"
RECORD = "CELLSCRIBE_MODEL_RECORD"
RATE_PLATFORM = "CELLSCRIBE_MODEL_RATE_PLATFORM"
RATE_WORKSPACE = "CELLSCRIBE_MODEL_RATE_WORKSPACE"


class Price(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    input: Decimal = Field(ge=0)
    output: Decimal = Field(ge=0)


class ModelSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    mode: Literal["gemini", "openai", "recorded", "scripted"]
    primary: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    api_key: str | None = Field(default=None, repr=False)
    prices: Mapping[str, Price]
    recordings: str | None = None
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    daily_budget: Decimal | None = Field(default=None, ge=0)
    embedding: str | None = Field(default=None, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    training_excluded: bool = False
    regions: tuple[str, ...] = ()
    endpoint: str | None = Field(default=None, max_length=300, pattern=r"^https?://[^\s]+$")
    secondary: str | None = Field(default=None, min_length=1, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    secondary_mode: Literal["gemini", "openai"] | None = None
    secondary_endpoint: str | None = Field(default=None, max_length=300, pattern=r"^https?://[^\s]+$")
    secondary_api_key: str | None = Field(default=None, repr=False)
    secondary_regions: tuple[str, ...] = ()
    secondary_training_excluded: bool = False
    airgapped: bool = False
    record: bool = False
    rate_platform: int | None = Field(default=None, ge=1)
    rate_workspace: int | None = Field(default=None, ge=1)

    @field_validator("regions", "secondary_regions", mode="before")
    @classmethod
    def parse_regions(cls, value: object) -> object:
        if isinstance(value, str):
            return tuple(part.strip().lower() for part in value.split(",") if part.strip())
        return value

    @field_validator("prices", mode="before")
    @classmethod
    def parse_prices(cls, value: object) -> object:
        return json.loads(value) if isinstance(value, str) else value

    @field_validator(
        "daily_budget",
        "api_key",
        "recordings",
        "embedding",
        "endpoint",
        "secondary",
        "secondary_mode",
        "secondary_endpoint",
        "secondary_api_key",
        "rate_platform",
        "rate_workspace",
        mode="before",
    )
    @classmethod
    def empty_is_none(cls, value: object) -> object:
        return None if value == "" else value


def flag(value: str | None) -> bool:
    return (value or "").strip().lower() == "true"


def load_model_settings(environ: Mapping[str, str] | None = None) -> ModelSettings:
    source = os.environ if environ is None else environ
    return ModelSettings.model_validate(
        {
            "mode": source.get(MODE),
            "primary": source.get(PRIMARY),
            "api_key": source.get(API_KEY),
            "prices": source.get(PRICES),
            "recordings": source.get(RECORDINGS),
            "currency": source.get(CURRENCY),
            "daily_budget": source.get(DAILY_BUDGET),
            "embedding": source.get(EMBEDDING),
            "training_excluded": flag(source.get(TRAINING_EXCLUDED)),
            "regions": source.get(REGIONS, ""),
            "endpoint": source.get(ENDPOINT),
            "secondary": source.get(SECONDARY),
            "secondary_mode": source.get(SECONDARY_MODE),
            "secondary_endpoint": source.get(SECONDARY_ENDPOINT),
            "secondary_api_key": source.get(SECONDARY_API_KEY),
            "secondary_regions": source.get(SECONDARY_REGIONS, ""),
            "secondary_training_excluded": flag(source.get(SECONDARY_TRAINING_EXCLUDED)),
            "airgapped": flag(source.get(AIRGAPPED)),
            "record": flag(source.get(RECORD)),
            "rate_platform": source.get(RATE_PLATFORM),
            "rate_workspace": source.get(RATE_WORKSPACE),
        }
    )


# Model settings from the environment, no defaults, loaded only when the model is first used.

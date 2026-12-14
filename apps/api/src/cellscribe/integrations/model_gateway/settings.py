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


class Price(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    input: Decimal = Field(ge=0)
    output: Decimal = Field(ge=0)


class ModelSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    mode: Literal["gemini", "recorded", "scripted"]
    primary: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    api_key: str | None = Field(default=None, repr=False)
    prices: Mapping[str, Price]
    recordings: str | None = None
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    daily_budget: Decimal | None = Field(default=None, ge=0)
    embedding: str | None = Field(default=None, max_length=100, pattern=r"^[A-Za-z0-9._-]+$")
    training_excluded: bool = False
    regions: tuple[str, ...] = ()

    @field_validator("regions", mode="before")
    @classmethod
    def parse_regions(cls, value: object) -> object:
        if isinstance(value, str):
            return tuple(part.strip().lower() for part in value.split(",") if part.strip())
        return value

    @field_validator("prices", mode="before")
    @classmethod
    def parse_prices(cls, value: object) -> object:
        return json.loads(value) if isinstance(value, str) else value

    @field_validator("daily_budget", "api_key", "recordings", "embedding", mode="before")
    @classmethod
    def empty_is_none(cls, value: object) -> object:
        return None if value == "" else value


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
            "training_excluded": source.get(TRAINING_EXCLUDED, "").strip().lower() == "true",
            "regions": source.get(REGIONS, ""),
        }
    )


# Model settings from the environment, no defaults, loaded only when the model is first used.

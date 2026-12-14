import json
from typing import get_args

import pytest

from cellscribe.integrations.model_gateway.factory import GatewayRefusedError, load_gateway, serves_region
from cellscribe.integrations.model_gateway.gemini import build_body
from cellscribe.integrations.model_gateway.settings import load_model_settings
from cellscribe.integrations.model_gateway.types import ModelRequest
from cellscribe.modules.ai.calls.limits import OUTPUT_CAPS
from cellscribe.modules.ai.calls.types import Purpose

PRICES = json.dumps({"m": {"input": "0.1", "output": "0.4"}})
SAFE = {
    "CELLSCRIBE_MODEL_MODE": "gemini",
    "CELLSCRIBE_MODEL_PRIMARY": "m",
    "CELLSCRIBE_MODEL_PRICES": PRICES,
    "CELLSCRIBE_AI_CURRENCY": "USD",
    "CELLSCRIBE_MODEL_API_KEY": "k",
    "CELLSCRIBE_ENVIRONMENT": "production",
    "CELLSCRIBE_MODEL_TRAINING_EXCLUDED": "true",
    "CELLSCRIBE_MODEL_REGIONS": "eu, EU-West",
    "CELLSCRIBE_AI_DAILY_BUDGET": "5",
}


def test_production_starts_with_every_guard_in_place() -> None:
    assert load_gateway(SAFE).provider == "gemini"
    assert load_model_settings(SAFE).regions == ("eu", "eu-west")


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"CELLSCRIBE_MODEL_TRAINING_EXCLUDED": ""}, "training"),
        ({"CELLSCRIBE_MODEL_TRAINING_EXCLUDED": "false"}, "training"),
        ({"CELLSCRIBE_MODEL_REGIONS": ""}, "regions"),
        ({"CELLSCRIBE_AI_DAILY_BUDGET": ""}, "budget"),
        ({"CELLSCRIBE_AI_DAILY_BUDGET": "0"}, "budget"),
    ],
)
def test_production_refuses_to_start_without_a_guard(change: dict[str, str], message: str) -> None:
    with pytest.raises(GatewayRefusedError, match=message):
        load_gateway({**SAFE, **change})


def test_development_starts_without_the_guards() -> None:
    open_dev = {**SAFE, "CELLSCRIBE_ENVIRONMENT": "development", "CELLSCRIBE_MODEL_TRAINING_EXCLUDED": ""}
    assert load_gateway({**open_dev, "CELLSCRIBE_AI_DAILY_BUDGET": ""}).provider == "gemini"


def test_the_region_rule() -> None:
    assert serves_region(("eu",), "EU ".strip())
    assert not serves_region(("eu",), "us")
    assert not serves_region(("eu",), None)


def test_gemini_body_uses_the_current_field_names_and_the_output_cap() -> None:
    body = build_body(ModelRequest("s", "p", {"type": "object"}, 300))
    config = body["generationConfig"]
    assert config["maxOutputTokens"] == 300
    assert config["responseFormat"] == {
        "text": {"mimeType": "APPLICATION_JSON", "schema": {"type": "object"}}
    }
    assert "responseMimeType" not in config


def test_every_purpose_has_an_output_cap() -> None:
    assert set(OUTPUT_CAPS) == set(get_args(Purpose))
    assert all(0 < cap <= 2000 for cap in OUTPUT_CAPS.values())


# Unit tests: production start refusals, the region rule, Gemini's request body and the per-purpose caps.

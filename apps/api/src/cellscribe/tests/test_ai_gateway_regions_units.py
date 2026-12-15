import json

import pytest

from cellscribe.integrations.model_gateway.factory import GatewayRefusedError, load_gateway
from cellscribe.integrations.model_gateway.hosts import is_local_host
from cellscribe.integrations.model_gateway.settings import load_model_settings
from cellscribe.modules.ai.calls.failover import counts_for_health

PRICES = json.dumps({"m": {"input": "0.1", "output": "0.4"}, "n": {"input": "0.1", "output": "0.4"}})
PRODUCTION = {
    "CELLSCRIBE_MODEL_PRIMARY": "m",
    "CELLSCRIBE_MODEL_PRICES": PRICES,
    "CELLSCRIBE_AI_CURRENCY": "USD",
    "CELLSCRIBE_MODEL_MODE": "openai",
    "CELLSCRIBE_MODEL_ENDPOINT": "https://llm.example.com/v1",
    "CELLSCRIBE_ENVIRONMENT": "production",
    "CELLSCRIBE_AI_DAILY_BUDGET": "5",
    "CELLSCRIBE_MODEL_TRAINING_EXCLUDED": "true",
    "CELLSCRIBE_MODEL_REGIONS": "eu",
}
SECONDARY = {**PRODUCTION, "CELLSCRIBE_MODEL_SECONDARY": "n"}


def test_the_secondary_reads_its_own_regions_and_training_flag() -> None:
    found = load_model_settings(
        {
            **SECONDARY,
            "CELLSCRIBE_MODEL_SECONDARY_REGIONS": "US, eu",
            "CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED": "true",
        }
    )
    assert (found.secondary_regions, found.secondary_training_excluded) == (("us", "eu"), True)
    assert load_model_settings(SECONDARY).secondary_regions == ()


def test_production_needs_the_secondary_to_carry_its_own_attestations() -> None:
    with pytest.raises(GatewayRefusedError, match="secondary model whose inputs"):
        load_gateway({**SECONDARY, "CELLSCRIBE_MODEL_SECONDARY_REGIONS": "eu"})
    with pytest.raises(GatewayRefusedError, match="regions the secondary"):
        load_gateway({**SECONDARY, "CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED": "true"})
    complete = {
        **SECONDARY,
        "CELLSCRIBE_MODEL_SECONDARY_REGIONS": "eu",
        "CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED": "true",
    }
    assert load_gateway(complete).provider == "openai"


@pytest.mark.parametrize("name", ["ENDPOINT", "SECONDARY_ENDPOINT"])
def test_production_reaches_hosted_endpoints_over_https_only(name: str) -> None:
    both = {
        **SECONDARY,
        "CELLSCRIBE_MODEL_SECONDARY_REGIONS": "eu",
        "CELLSCRIBE_MODEL_SECONDARY_TRAINING_EXCLUDED": "true",
    }
    with pytest.raises(GatewayRefusedError, match="https"):
        load_gateway({**both, f"CELLSCRIBE_MODEL_{name}": "http://llm.example.com/v1"})
    assert load_gateway({**both, f"CELLSCRIBE_MODEL_{name}": "http://llm.local:8000/v1"}).provider == "openai"


def test_only_server_errors_timeouts_and_network_failures_count_towards_health() -> None:
    assert counts_for_health("ok", None)
    assert counts_for_health("timeout", "timeout")
    assert counts_for_health("error", "network")
    assert counts_for_health("error", "http_503")
    for code in ("http_400", "http_413", "http_429", "http_5", "http_5000", "empty_reply", None):
        assert not counts_for_health("error", code)


def test_the_air_gap_refuses_numeric_hosts_but_keeps_single_label_names() -> None:
    for host in ("2130706433", "0x7f000001", "0X08080808", "134744072"):
        assert not is_local_host(host)
    for host in ("ollama", "model-server", "deadbeef", "127.0.0.1"):
        assert is_local_host(host)


# Unit tests of the secondary's own attestations, https in production, health counting and numeric hosts.

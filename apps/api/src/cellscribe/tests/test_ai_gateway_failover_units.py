import asyncio
import json
from decimal import Decimal
from pathlib import Path

import httpx2
import pytest

from cellscribe.integrations.model_gateway.factory import GatewayRefusedError, load_gateway
from cellscribe.integrations.model_gateway.hosts import is_local_host
from cellscribe.integrations.model_gateway.openai_compatible import (
    Endpoint,
    OpenAICompatibleGateway,
    build_body,
)
from cellscribe.integrations.model_gateway.recorded import RecordedGateway
from cellscribe.integrations.model_gateway.recording import RecordingGateway
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import load_model_settings
from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply, ModelRequest
from cellscribe.modules.ai.calls.failover import FailoverCounts, is_unhealthy
from cellscribe.modules.ai.checker import split_segments
from cellscribe.modules.ai.notes.names import Names, fill, fill_segments
from cellscribe.modules.ai.types import Fact, Packet

REQUEST = ModelRequest("system", "prompt", {"type": "object"}, 300)
PRICES = json.dumps({"m": {"input": "0.1", "output": "0.4"}, "n": {"input": "0.1", "output": "0.4"}})
BASE = {
    "CELLSCRIBE_MODEL_PRIMARY": "m",
    "CELLSCRIBE_MODEL_PRICES": PRICES,
    "CELLSCRIBE_AI_CURRENCY": "USD",
    "CELLSCRIBE_MODEL_MODE": "openai",
    "CELLSCRIBE_MODEL_ENDPOINT": "http://llm.local:8000/v1",
}


def test_the_openai_body_is_a_schema_bound_zero_temperature_chat_request() -> None:
    body = build_body("m", REQUEST)
    assert body["temperature"] == 0
    assert body["max_completion_tokens"] == 300
    assert body["messages"][0] == {"role": "system", "content": "system"}
    assert body["response_format"]["type"] == "json_schema"
    assert body["response_format"]["json_schema"]["schema"] == {"type": "object"}


def test_the_openai_adapter_posts_with_a_bearer_retries_once_and_reads_usage(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    seen: list[httpx2.Request] = []

    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.append(request)
        if len(seen) == 1:
            return httpx2.Response(503, headers={"Retry-After": "0"})
        reply = {
            "choices": [{"message": {"content": "{}"}}],
            "usage": {"prompt_tokens": 7, "completion_tokens": 2},
        }
        return httpx2.Response(200, json=reply)

    async def no_sleep(_: float) -> None:
        return None

    monkeypatch.setattr(asyncio, "sleep", no_sleep)
    client = httpx2.AsyncClient(transport=httpx2.MockTransport(handler))
    gateway = OpenAICompatibleGateway("m", Endpoint("http://llm.local/v1/", "secret"), client)
    reply = asyncio.run(gateway.complete(REQUEST))
    assert (reply.text, reply.tokens_in, reply.tokens_out) == ("{}", 7, 2)
    assert [str(each.url) for each in seen] == ["http://llm.local/v1/chat/completions"] * 2
    assert seen[0].headers["authorization"] == "Bearer secret"


def test_the_openai_adapter_fails_on_an_empty_reply_and_a_bad_status() -> None:
    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(200, json={"choices": []})

    client = httpx2.AsyncClient(transport=httpx2.MockTransport(handler))
    gateway = OpenAICompatibleGateway("m", Endpoint("http://llm.local/v1"), client)
    with pytest.raises(ModelCallError, match="empty_reply"):
        asyncio.run(gateway.complete(REQUEST))
    denied = httpx2.AsyncClient(transport=httpx2.MockTransport(lambda _: httpx2.Response(401)))
    with pytest.raises(ModelCallError, match="http_401"):
        asyncio.run(OpenAICompatibleGateway("m", Endpoint("http://llm.local/v1"), denied).complete(REQUEST))


def test_the_air_gap_refuses_hosted_adapters_and_non_local_hosts() -> None:
    assert [is_local_host(each) for each in ("localhost", "10.1.2.3", "llm")] == [True] * 3
    assert [is_local_host(each) for each in ("api.openai.com", "8.8.8.8")] == [False] * 2
    allowed = {**BASE, "CELLSCRIBE_MODEL_AIRGAPPED": "true"}
    assert load_gateway(allowed).provider == "openai"
    for changes, message in (
        ({"CELLSCRIBE_MODEL_ENDPOINT": "https://api.example.com/v1"}, "local hosts only"),
        ({"CELLSCRIBE_MODEL_MODE": "gemini", "CELLSCRIBE_MODEL_API_KEY": "k"}, "no hosted adapter"),
        (
            {
                "CELLSCRIBE_MODEL_SECONDARY": "n",
                "CELLSCRIBE_MODEL_SECONDARY_ENDPOINT": "https://x.example.com",
            },
            "local",
        ),
    ):
        with pytest.raises(GatewayRefusedError, match=message):
            load_gateway({**allowed, **changes})
    with pytest.raises(ValueError, match="local hosts"):
        OpenAICompatibleGateway("m", Endpoint("https://api.example.com/v1", local_only=True))


def test_production_runs_the_openai_adapter_only_with_its_flags_and_never_records() -> None:
    production = {**BASE, "CELLSCRIBE_ENVIRONMENT": "production", "CELLSCRIBE_AI_DAILY_BUDGET": "5"}
    with pytest.raises(GatewayRefusedError, match="training"):
        load_gateway(production)
    ready = {**production, "CELLSCRIBE_MODEL_TRAINING_EXCLUDED": "true", "CELLSCRIBE_MODEL_REGIONS": "eu"}
    assert load_gateway(ready).provider == "openai"
    with pytest.raises(GatewayRefusedError, match="record"):
        load_gateway({**ready, "CELLSCRIBE_MODEL_RECORD": "true", "CELLSCRIBE_MODEL_RECORDINGS": "rec"})


def test_a_secondary_and_the_rate_limits_are_read_from_the_environment() -> None:
    found = load_model_settings(
        {
            **BASE,
            "CELLSCRIBE_MODEL_SECONDARY": "n",
            "CELLSCRIBE_MODEL_RATE_PLATFORM": "60",
            "CELLSCRIBE_MODEL_RATE_WORKSPACE": "",
        }
    )
    assert (found.secondary, found.rate_platform, found.rate_workspace) == ("n", 60, None)


def test_failover_needs_twenty_calls_and_more_than_five_percent_failed_or_slow() -> None:
    assert not is_unhealthy(FailoverCounts(19, 19, 19, 0))
    assert not is_unhealthy(FailoverCounts(20, 1, 1, 0))
    assert is_unhealthy(FailoverCounts(20, 2, 0, 0))
    assert is_unhealthy(FailoverCounts(100, 0, 6, 0))
    assert not is_unhealthy(FailoverCounts(100, 5, 5, 0))


def test_the_recording_writer_is_read_back_by_the_recorded_player(tmp_path: Path) -> None:
    reply = ModelReply('{"segments": []}', 11, 3, "m", None, 4)
    writer = RecordingGateway(ScriptedGateway([reply], "m"), tmp_path / "rec")
    asyncio.run(writer.complete(REQUEST))
    played = asyncio.run(RecordedGateway(tmp_path / "rec", "m").complete(REQUEST))
    assert (played.text, played.tokens_in, played.tokens_out) == ('{"segments": []}', 11, 3)
    vectors = asyncio.run(RecordingGateway(ScriptedGateway([], "m"), tmp_path / "rec").embed(["a b"]))
    again = asyncio.run(RecordedGateway(tmp_path / "rec", "m").embed(["a b"]))
    assert again.vectors == vectors.vectors


def test_placeholders_are_filled_after_the_answer_and_a_name_is_never_expanded_again() -> None:
    names = Names(cell="LHR{kpi}", site=None, kpi="Drop rate")
    assert fill("{cell} at {site} for {kpi}.", names) == "LHR{kpi} at the site for Drop rate."
    assert fill_segments([{"text": "{cell}"}, {"figure": {"fact_key": "k"}}], names)[1] == {
        "figure": {"fact_key": "k"}
    }


def test_an_edit_is_split_into_text_and_figure_segments_that_join_back_to_the_text() -> None:
    fact = Fact(key="value", kind="kpi_value", value=Decimal("98.2"), unit="%", precision=1)
    packet = Packet(facts=(fact,), identifiers=("{cell}",))
    text = "{cell} reached 98.2% today"
    segments = split_segments(text, packet)
    assert [list(each) for each in segments] == [["text"], ["figure"], ["text"]]
    assert segments[1]["figure"] == {"text": "98.2%", "fact_key": "value", "check": "match"}
    joined = "".join(each.get("text") or each["figure"]["text"] for each in segments)
    assert joined == text


# Unit tests of the OpenAI-compatible adapter, the air-gap, the recording writer, failover, placeholders.

import asyncio
import json
import socket
from decimal import Decimal
from pathlib import Path

import httpx2
import pytest

from cellscribe.core.text.mask import TextTooLongError, mask_personal
from cellscribe.integrations.model_gateway.factory import GatewayRefusedError, load_gateway
from cellscribe.integrations.model_gateway.gemini import GeminiGateway
from cellscribe.integrations.model_gateway.recorded import RecordedGateway, request_key
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import load_model_settings
from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply, ModelRequest
from cellscribe.modules.ai.calls.spend import state_of

REQUEST = ModelRequest("system", "prompt", {"type": "object"})
REPLY = ModelReply('{"a": 1}', 10, 5, "m", None, 3)
PRICES = json.dumps({"m": {"input": "0.1", "output": "0.4"}})
BASE = {"CELLSCRIBE_MODEL_PRIMARY": "m", "CELLSCRIBE_MODEL_PRICES": PRICES, "CELLSCRIBE_AI_CURRENCY": "USD"}


def test_no_socket_is_opened_by_the_fake_or_the_player(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    def refuse(*_: object, **__: object) -> None:
        raise AssertionError("an outbound socket was opened")

    monkeypatch.setattr(socket.socket, "connect", refuse)
    scripted = ScriptedGateway([REPLY])
    assert asyncio.run(scripted.complete(REQUEST)) == REPLY
    (tmp_path / f"{request_key(REQUEST)}.json").write_text('{"text": "{}", "tokens_in": 4}')
    played = asyncio.run(RecordedGateway(tmp_path, "m").complete(REQUEST))
    assert (played.text, played.tokens_in) == ("{}", 4)
    with pytest.raises(ModelCallError, match="no_recording"):
        asyncio.run(RecordedGateway(tmp_path, "m").complete(ModelRequest("x", "y", {})))


def test_gemini_sends_temperature_zero_and_json_and_retries_once(monkeypatch: pytest.MonkeyPatch) -> None:
    seen: list[httpx2.Request] = []
    waits: list[float] = []

    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.append(request)
        if len(seen) == 1:
            return httpx2.Response(429, headers={"Retry-After": "2"})
        body = {
            "candidates": [{"content": {"parts": [{"text": "{}"}]}}],
            "usageMetadata": {"promptTokenCount": 7, "candidatesTokenCount": 2},
        }
        return httpx2.Response(200, json=body)

    async def no_sleep(seconds: float) -> None:
        waits.append(seconds)

    monkeypatch.setattr(asyncio, "sleep", no_sleep)
    client = httpx2.AsyncClient(transport=httpx2.MockTransport(handler))
    reply = asyncio.run(GeminiGateway("m", "key-123", client).complete(REQUEST))
    assert (reply.text, reply.tokens_in, reply.tokens_out, waits) == ("{}", 7, 2, [2.0])
    sent = json.loads(seen[1].content)
    assert sent["generationConfig"]["temperature"] == 0
    assert seen[1].headers["x-goog-api-key"] == "key-123"
    assert "key-123" not in str(seen[1].url)


def test_gemini_gives_up_after_one_retry_and_reports_a_timeout(monkeypatch: pytest.MonkeyPatch) -> None:
    async def no_sleep(seconds: float) -> None:
        return None

    monkeypatch.setattr(asyncio, "sleep", no_sleep)
    always = httpx2.MockTransport(lambda request: httpx2.Response(503))
    with pytest.raises(ModelCallError, match="http_503"):
        asyncio.run(GeminiGateway("m", "k", httpx2.AsyncClient(transport=always)).complete(REQUEST))

    def slow(request: httpx2.Request) -> httpx2.Response:
        raise httpx2.ReadTimeout("slow")

    late = httpx2.AsyncClient(transport=httpx2.MockTransport(slow))
    with pytest.raises(ModelCallError, match="timeout"):
        asyncio.run(GeminiGateway("m", "k", late).complete(REQUEST))


def test_settings_have_no_defaults_and_production_refuses_the_fakes(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="mode"):
        load_model_settings({})
    recorded = {**BASE, "CELLSCRIBE_MODEL_MODE": "recorded", "CELLSCRIBE_MODEL_RECORDINGS": str(tmp_path)}
    assert load_gateway({**recorded, "CELLSCRIBE_ENVIRONMENT": "test"}).provider == "recorded"
    for mode in ("recorded", "scripted"):
        with pytest.raises(GatewayRefusedError):
            load_gateway({**recorded, "CELLSCRIBE_MODEL_MODE": mode, "CELLSCRIBE_ENVIRONMENT": "production"})
    safe = {
        "CELLSCRIBE_MODEL_MODE": "gemini",
        "CELLSCRIBE_ENVIRONMENT": "production",
        "CELLSCRIBE_MODEL_TRAINING_EXCLUDED": "true",
        "CELLSCRIBE_MODEL_REGIONS": "eu",
        "CELLSCRIBE_AI_DAILY_BUDGET": "5",
    }
    with pytest.raises(GatewayRefusedError, match="API key"):
        load_gateway({**BASE, **safe})


def test_the_mask_hides_personal_data_and_refuses_long_text() -> None:
    masked = mask_personal("mail a.b@example.com imsi 262011234567890 call +49 170 1234567")
    assert "example.com" not in masked
    assert "262011234567890" not in masked
    assert "1234567" not in masked
    with pytest.raises(TextTooLongError):
        mask_personal("x" * 21, limit=20)


def test_the_budget_states() -> None:
    budget = Decimal(10)
    states = [state_of(Decimal(x), budget) for x in (9, 10, 11.9, 12)]
    assert states == ["within", "over", "over", "stopped"]
    assert state_of(Decimal(99), None) == "no_budget"


# Unit tests: the fakes, no socket, Gemini's request and retry, the refusals, the mask.

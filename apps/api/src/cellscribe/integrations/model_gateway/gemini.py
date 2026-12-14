import asyncio
import time
from collections.abc import Sequence
from typing import Any

import httpx2

from cellscribe.integrations.model_gateway.embeddings import embed_texts
from cellscribe.integrations.model_gateway.types import (
    DEFAULT_EMBEDDING_MODEL,
    EmbedReply,
    ModelCallError,
    ModelReply,
    ModelRequest,
    ModelTimeoutError,
)

BASE = "https://generativelanguage.googleapis.com/v1beta/models"
TIMEOUT_SECONDS = 30.0
MAX_RETRY_WAIT = 10.0
RETRYABLE = frozenset((429, 500, 502, 503, 504))


def build_body(request: ModelRequest) -> dict[str, Any]:
    return {
        "systemInstruction": {"parts": [{"text": request.system}]},
        "contents": [{"role": "user", "parts": [{"text": request.prompt}]}],
        "generationConfig": {
            "temperature": 0,
            "maxOutputTokens": request.max_output_tokens,
            "responseFormat": {"text": {"mimeType": "APPLICATION_JSON", "schema": request.schema}},
        },
    }


def read_reply(data: dict[str, Any], model: str, started: float) -> ModelReply:
    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError):
        raise ModelCallError("empty_reply") from None
    usage = data.get("usageMetadata", {})
    return ModelReply(
        text=str(text),
        tokens_in=int(usage.get("promptTokenCount", 0)),
        tokens_out=int(usage.get("candidatesTokenCount", 0)),
        model=model,
        model_version=data.get("modelVersion"),
        latency_ms=int((time.monotonic() - started) * 1000),
    )


def wait_seconds(response: httpx2.Response) -> float:
    try:
        return min(max(float(response.headers.get("retry-after", "1")), 0.0), MAX_RETRY_WAIT)
    except ValueError:
        return 1.0


class GeminiGateway:
    provider = "gemini"

    def __init__(
        self,
        model: str,
        api_key: str,
        client: httpx2.AsyncClient | None = None,
        embedding_model: str = DEFAULT_EMBEDDING_MODEL,
    ) -> None:
        self.model = model
        self.embedding_model = embedding_model
        self.key = api_key
        self.client = client or httpx2.AsyncClient(follow_redirects=False, trust_env=False)

    async def embed(self, texts: Sequence[str], *, query: bool = False) -> EmbedReply:
        return await embed_texts(self.client, self.key, self.embedding_model, texts, query)

    async def complete(self, request: ModelRequest) -> ModelReply:
        started = time.monotonic()
        response = await self.post(request)
        if response.status_code in RETRYABLE:
            await asyncio.sleep(wait_seconds(response))
            response = await self.post(request)
        if response.status_code != 200:
            raise ModelCallError(f"http_{response.status_code}")
        return read_reply(response.json(), self.model, started)

    async def post(self, request: ModelRequest) -> httpx2.Response:
        try:
            return await self.client.post(
                f"{BASE}/{self.model}:generateContent",
                json=build_body(request),
                headers={"x-goog-api-key": self.key},
                timeout=TIMEOUT_SECONDS,
            )
        except httpx2.TimeoutException:
            raise ModelTimeoutError() from None
        except httpx2.HTTPError:
            raise ModelCallError("network") from None


# The Gemini adapter: one POST to generateContent at temperature 0 with JSON output, one retry on 429 or 5xx.

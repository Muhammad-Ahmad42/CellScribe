import asyncio
import time
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any

import httpx2

from cellscribe.integrations.model_gateway.hosts import is_local_url
from cellscribe.integrations.model_gateway.openai_embeddings import embed_texts
from cellscribe.integrations.model_gateway.types import (
    DEFAULT_EMBEDDING_MODEL,
    EmbedReply,
    ModelCallError,
    ModelReply,
    ModelRequest,
    ModelTimeoutError,
)

TIMEOUT_SECONDS = 30.0
MAX_RETRY_WAIT = 10.0
RETRYABLE = frozenset((429, 500, 502, 503, 504))
SCHEMA_NAME = "cellscribe_response"


def build_body(model: str, request: ModelRequest) -> dict[str, Any]:
    return {
        "model": model,
        "messages": [
            {"role": "system", "content": request.system},
            {"role": "user", "content": request.prompt},
        ],
        "temperature": 0,
        "max_completion_tokens": request.max_output_tokens,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": SCHEMA_NAME, "schema": request.schema, "strict": False},
        },
    }


def read_reply(data: dict[str, Any], model: str, started: float) -> ModelReply:
    try:
        text = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        raise ModelCallError("empty_reply") from None
    if not isinstance(text, str) or not text:
        raise ModelCallError("empty_reply")
    usage = data.get("usage") or {}
    return ModelReply(
        text=text,
        tokens_in=int(usage.get("prompt_tokens", 0)),
        tokens_out=int(usage.get("completion_tokens", 0)),
        model=model,
        model_version=data.get("system_fingerprint") or data.get("model"),
        latency_ms=int((time.monotonic() - started) * 1000),
    )


def wait_seconds(response: httpx2.Response) -> float:
    try:
        return min(max(float(response.headers.get("retry-after", "1")), 0.0), MAX_RETRY_WAIT)
    except ValueError:
        return 1.0


@dataclass(frozen=True)
class Endpoint:
    url: str
    api_key: str | None = None
    embedding_model: str | None = None
    local_only: bool = False


class OpenAICompatibleGateway:
    provider = "openai"

    def __init__(self, model: str, endpoint: Endpoint, client: httpx2.AsyncClient | None = None) -> None:
        if endpoint.local_only and not is_local_url(endpoint.url):
            raise ValueError("an air-gapped install reaches local hosts only")
        self.model = model
        self.base = endpoint.url.rstrip("/")
        self.key = endpoint.api_key
        self.embedding_model = endpoint.embedding_model or DEFAULT_EMBEDDING_MODEL
        self.has_embedding = endpoint.embedding_model is not None
        self.client = client or httpx2.AsyncClient(follow_redirects=False, trust_env=False)

    def headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.key}"} if self.key else {}

    async def embed(self, texts: Sequence[str], *, query: bool = False) -> EmbedReply:
        if not self.has_embedding:
            raise ModelCallError("no_embedding")
        return await embed_texts(self.client, self.base, self.headers(), self.embedding_model, texts)

    async def complete(self, request: ModelRequest) -> ModelReply:
        started = time.monotonic()
        response = await self.post(request)
        if response.status_code in RETRYABLE:
            await asyncio.sleep(wait_seconds(response))
            response = await self.post(request)
        if response.status_code != 200:
            raise ModelCallError(f"http_{response.status_code}")
        try:
            data = response.json()
        except ValueError:
            raise ModelCallError("empty_reply") from None
        return read_reply(data if isinstance(data, dict) else {}, self.model, started)

    async def post(self, request: ModelRequest) -> httpx2.Response:
        try:
            return await self.client.post(
                f"{self.base}/chat/completions",
                json=build_body(self.model, request),
                headers=self.headers(),
                timeout=TIMEOUT_SECONDS,
            )
        except httpx2.TimeoutException:
            raise ModelTimeoutError() from None
        except httpx2.HTTPError:
            raise ModelCallError("network") from None


# The OpenAI-compatible adapter: chat/completions at temperature 0, JSON schema, one retry on 429 or 5xx.

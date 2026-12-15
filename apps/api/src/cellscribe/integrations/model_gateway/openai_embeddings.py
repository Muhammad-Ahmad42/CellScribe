import asyncio
import time
from collections.abc import Sequence
from typing import Any

import httpx2

from cellscribe.integrations.model_gateway.embeddings import unit_length
from cellscribe.integrations.model_gateway.types import (
    EMBEDDING_DIMENSIONS,
    EmbedReply,
    ModelCallError,
    ModelTimeoutError,
)

BATCH = 100
TIMEOUT_SECONDS = 30.0
RETRYABLE = frozenset((429, 500, 502, 503, 504))


def read_vectors(data: dict[str, Any], expected: int) -> tuple[list[list[float]], int]:
    try:
        items = sorted(data["data"], key=lambda item: int(item["index"]))
        found = [[float(each) for each in item["embedding"]] for item in items]
        tokens = int((data.get("usage") or {}).get("prompt_tokens", 0))
    except (KeyError, TypeError, ValueError):
        raise ModelCallError("empty_reply") from None
    if len(found) != expected or any(len(each) != EMBEDDING_DIMENSIONS for each in found):
        raise ModelCallError("wrong_size")
    return [unit_length(each) for each in found], tokens


async def post_batch(
    client: httpx2.AsyncClient, base: str, headers: dict[str, str], model: str, texts: Sequence[str]
) -> dict[str, Any]:
    body = {"model": model, "input": list(texts), "dimensions": EMBEDDING_DIMENSIONS}
    for attempt in (1, 2):
        try:
            response = await client.post(
                f"{base}/embeddings", json=body, headers=headers, timeout=TIMEOUT_SECONDS
            )
        except httpx2.TimeoutException:
            raise ModelTimeoutError() from None
        except httpx2.HTTPError:
            raise ModelCallError("network") from None
        if response.status_code in RETRYABLE and attempt == 1:
            await asyncio.sleep(1.0)
            continue
        if response.status_code != 200:
            raise ModelCallError(f"http_{response.status_code}")
        data = response.json()
        return data if isinstance(data, dict) else {}
    raise ModelCallError("network")


async def embed_texts(
    client: httpx2.AsyncClient, base: str, headers: dict[str, str], model: str, texts: Sequence[str]
) -> EmbedReply:
    started = time.monotonic()
    vectors: list[list[float]] = []
    tokens = 0
    for start in range(0, len(texts), BATCH):
        part = texts[start : start + BATCH]
        found, used = read_vectors(await post_batch(client, base, headers, model, part), len(part))
        vectors.extend(found)
        tokens += used
    return EmbedReply(vectors, tokens, model, int((time.monotonic() - started) * 1000))


# The OpenAI-compatible embeddings call: 768 numbers per text, scaled to length one, in batches of 100.

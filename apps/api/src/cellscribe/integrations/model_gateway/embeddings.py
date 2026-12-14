import asyncio
import math
import time
from collections.abc import Sequence
from typing import Any

import httpx2

from cellscribe.integrations.model_gateway.types import (
    EMBEDDING_DIMENSIONS,
    EmbedReply,
    ModelCallError,
    ModelTimeoutError,
)

BASE = "https://generativelanguage.googleapis.com/v1beta/models"
BATCH = 100
TIMEOUT_SECONDS = 30.0
RETRYABLE = frozenset((429, 500, 502, 503, 504))
CHARS_PER_TOKEN = 4


def unit_length(vector: list[float]) -> list[float]:
    norm = math.sqrt(sum(each * each for each in vector))
    return [each / norm for each in vector] if norm else vector


def build_body(model: str, texts: Sequence[str], query: bool) -> dict[str, Any]:
    task = "RETRIEVAL_QUERY" if query else "RETRIEVAL_DOCUMENT"
    return {
        "requests": [
            {
                "model": f"models/{model}",
                "content": {"parts": [{"text": each}]},
                "taskType": task,
                "outputDimensionality": EMBEDDING_DIMENSIONS,
            }
            for each in texts
        ]
    }


def read_vectors(data: dict[str, Any], expected: int) -> list[list[float]]:
    try:
        found = [[float(each) for each in item["values"]] for item in data["embeddings"]]
    except (KeyError, TypeError, ValueError):
        raise ModelCallError("empty_reply") from None
    if len(found) != expected or any(len(each) != EMBEDDING_DIMENSIONS for each in found):
        raise ModelCallError("wrong_size")
    return [unit_length(each) for each in found]


async def post_batch(
    client: httpx2.AsyncClient, key: str, model: str, texts: Sequence[str], query: bool
) -> dict[str, Any]:
    for attempt in (1, 2):
        try:
            response = await client.post(
                f"{BASE}/{model}:batchEmbedContents",
                json=build_body(model, texts, query),
                headers={"x-goog-api-key": key},
                timeout=TIMEOUT_SECONDS,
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
        body = response.json()
        return body if isinstance(body, dict) else {}
    raise ModelCallError("network")


async def embed_texts(
    client: httpx2.AsyncClient, key: str, model: str, texts: Sequence[str], query: bool
) -> EmbedReply:
    started = time.monotonic()
    vectors: list[list[float]] = []
    for start in range(0, len(texts), BATCH):
        part = texts[start : start + BATCH]
        vectors.extend(read_vectors(await post_batch(client, key, model, part, query), len(part)))
    tokens = sum(len(each) for each in texts) // CHARS_PER_TOKEN + len(texts)
    return EmbedReply(vectors, tokens, model, int((time.monotonic() - started) * 1000))


# Gemini's batchEmbedContents: 768 numbers per text, scaled to length one, in batches of 100.

import json
import os
from collections.abc import Sequence
from pathlib import Path
from typing import Any

from cellscribe.integrations.model_gateway.recorded import embed_key, request_key
from cellscribe.integrations.model_gateway.types import (
    Embedder,
    EmbedReply,
    Gateway,
    ModelCallError,
    ModelReply,
    ModelRequest,
)


def write_recording(directory: Path, key: str, content: dict[str, Any]) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / f"{key}.json"
    partial = directory / f"{key}.json.part"
    partial.write_text(json.dumps(content, sort_keys=True), encoding="utf-8")
    os.replace(partial, target)


class RecordingGateway:
    def __init__(self, inner: Gateway, directory: Path) -> None:
        self.inner = inner
        self.directory = directory
        self.provider = inner.provider
        self.model = inner.model
        self.embedding_model = getattr(inner, "embedding_model", "")

    async def complete(self, request: ModelRequest) -> ModelReply:
        reply = await self.inner.complete(request)
        content = {"text": reply.text, "tokens_in": reply.tokens_in, "tokens_out": reply.tokens_out}
        write_recording(self.directory, request_key(request), content)
        return reply

    async def embed(self, texts: Sequence[str], *, query: bool = False) -> EmbedReply:
        if not isinstance(self.inner, Embedder):
            raise ModelCallError("no_embedding")
        reply = await self.inner.embed(texts, query=query)
        content = {"vectors": reply.vectors, "tokens_in": reply.tokens_in}
        write_recording(self.directory, embed_key(texts, query), content)
        return reply


# Wraps a real adapter and writes each answer to the file the recorded player reads, named by hash.

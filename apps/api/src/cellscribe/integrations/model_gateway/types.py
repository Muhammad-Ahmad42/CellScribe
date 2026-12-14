from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Protocol, runtime_checkable


@dataclass(frozen=True)
class ModelRequest:
    system: str
    prompt: str
    schema: dict[str, Any]
    max_output_tokens: int = 1024


@dataclass(frozen=True)
class ModelReply:
    text: str
    tokens_in: int
    tokens_out: int
    model: str
    model_version: str | None
    latency_ms: int


class ModelCallError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


class ModelTimeoutError(ModelCallError):
    def __init__(self) -> None:
        super().__init__("timeout")


class Gateway(Protocol):
    provider: str
    model: str

    async def complete(self, request: ModelRequest) -> ModelReply: ...


@dataclass(frozen=True)
class EmbedReply:
    vectors: list[list[float]]
    tokens_in: int
    model: str
    latency_ms: int


@runtime_checkable
class Embedder(Protocol):
    embedding_model: str

    async def embed(self, texts: Sequence[str], *, query: bool = False) -> EmbedReply: ...


EMBEDDING_DIMENSIONS = 768
DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001"


# The request, the reply and the failures every adapter shares, and the embedding contract.

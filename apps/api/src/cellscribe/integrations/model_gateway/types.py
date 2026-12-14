from dataclasses import dataclass
from typing import Any, Protocol


@dataclass(frozen=True)
class ModelRequest:
    system: str
    prompt: str
    schema: dict[str, Any]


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


# The request, the reply and the failures every adapter shares.

import hashlib
import re
from collections.abc import Sequence

from cellscribe.integrations.model_gateway.embeddings import unit_length
from cellscribe.integrations.model_gateway.types import (
    DEFAULT_EMBEDDING_MODEL,
    EMBEDDING_DIMENSIONS,
    EmbedReply,
    ModelCallError,
    ModelReply,
    ModelRequest,
)

WORD = re.compile(r"[a-z0-9]+")


def word_vector(text: str) -> list[float]:
    vector = [0.0] * EMBEDDING_DIMENSIONS
    for word in WORD.findall(text.lower()):
        vector[int.from_bytes(hashlib.sha256(word.encode()).digest()[:4], "big") % EMBEDDING_DIMENSIONS] += (
            1.0
        )
    return unit_length(vector)


class ScriptedGateway:
    provider = "scripted"

    def __init__(self, replies: Sequence[ModelReply | ModelCallError], model: str = "scripted") -> None:
        self.model = model
        self.embedding_model = DEFAULT_EMBEDDING_MODEL
        self.replies = list(replies)
        self.requests: list[ModelRequest] = []
        self.embedded: list[str] = []

    async def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        if not self.replies:
            raise ModelCallError("script_exhausted")
        step = self.replies.pop(0)
        if isinstance(step, ModelCallError):
            raise step
        return step

    async def embed(self, texts: Sequence[str], *, query: bool = False) -> EmbedReply:
        self.embedded.extend(texts)
        tokens = sum(len(each.split()) for each in texts)
        return EmbedReply([word_vector(each) for each in texts], tokens, self.embedding_model, 0)


# A scripted fake: returns the replies or raises the failures it was given, in order; embeds words by hashing.

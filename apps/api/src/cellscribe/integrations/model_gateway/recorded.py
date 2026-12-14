import hashlib
import json
from pathlib import Path

from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply, ModelRequest


def request_key(request: ModelRequest) -> str:
    canonical = json.dumps([request.system, request.prompt, request.schema], sort_keys=True)
    return hashlib.sha256(canonical.encode()).hexdigest()


class RecordedGateway:
    provider = "recorded"

    def __init__(self, directory: Path, model: str) -> None:
        self.directory = directory
        self.model = model

    async def complete(self, request: ModelRequest) -> ModelReply:
        path = self.directory / f"{request_key(request)}.json"
        if not path.is_file():
            raise ModelCallError("no_recording")
        data = json.loads(path.read_text(encoding="utf-8"))
        return ModelReply(
            text=str(data["text"]),
            tokens_in=int(data.get("tokens_in", 0)),
            tokens_out=int(data.get("tokens_out", 0)),
            model=self.model,
            model_version=None,
            latency_ms=0,
        )


# Plays back recorded responses from files named by the request's hash; a missing one is a failure.

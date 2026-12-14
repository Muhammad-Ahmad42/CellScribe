from collections.abc import Sequence

from cellscribe.integrations.model_gateway.types import ModelCallError, ModelReply, ModelRequest


class ScriptedGateway:
    provider = "scripted"

    def __init__(self, replies: Sequence[ModelReply | ModelCallError], model: str = "scripted") -> None:
        self.model = model
        self.replies = list(replies)
        self.requests: list[ModelRequest] = []

    async def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        if not self.replies:
            raise ModelCallError("script_exhausted")
        step = self.replies.pop(0)
        if isinstance(step, ModelCallError):
            raise step
        return step


# A scripted fake: returns the replies or raises the failures it was given, in order.

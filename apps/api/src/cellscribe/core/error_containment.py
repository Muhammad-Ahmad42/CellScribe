import json
import logging
import secrets

from fastapi import FastAPI
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from cellscribe.core.http_hardening import HARDENING_HEADERS
from cellscribe.core.problems import INTERNAL, PROBLEM_MEDIA_TYPE

logger = logging.getLogger("cellscribe.errors")


def _trace_id(scope: Scope) -> str:
    found = scope.get("state", {}).get("trace_id")
    return found if isinstance(found, str) else secrets.token_hex(16)


async def _send_internal(scope: Scope, send: Send) -> None:
    trace_id = _trace_id(scope)
    logger.error("unexpected error before an answer", extra={"trace_id": trace_id})
    body = {"type": INTERNAL.uri, "title": INTERNAL.title, "status": INTERNAL.status, "trace_id": trace_id}
    headers = [(b"content-type", PROBLEM_MEDIA_TYPE.encode())]
    headers += [(name.lower().encode(), value.encode()) for name, value in HARDENING_HEADERS.items()]
    await send({"type": "http.response.start", "status": INTERNAL.status, "headers": headers})
    await send({"type": "http.response.body", "body": json.dumps(body).encode()})


class ContainErrors:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        started = False

        async def watched(message: Message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, receive, watched)
        except Exception:
            if not started:
                await _send_internal(scope, send)


class CellScribeApi(FastAPI):
    def build_middleware_stack(self) -> ASGIApp:
        return ContainErrors(super().build_middleware_stack())


# Outermost layer: an error the handlers already answered and logged by class stops here, never in Uvicorn.

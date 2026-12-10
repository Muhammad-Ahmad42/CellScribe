import re
import secrets
from collections.abc import Iterable, MutableMapping
from ipaddress import ip_address
from typing import Any

from starlette.requests import Request
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from cellscribe.core.config import Network

TRACEPARENT = re.compile(r"^[0-9a-f]{2}-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$")
EMPTY_TRACE = "0" * 32
DROPPED = {b"server", b"x-powered-by"}
HARDENING_HEADERS = {"X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"}


def peer_is_trusted(scope: Scope, forwarders: Iterable[Network]) -> bool:
    client = scope.get("client")
    if not client:
        return False
    try:
        address = ip_address(str(client[0]))
    except ValueError:
        return False
    return any(address in network for network in forwarders)


def forwarded_trace(scope: Scope) -> str | None:
    for name, value in scope.get("headers", []):
        if name == b"traceparent":
            match = TRACEPARENT.match(value.decode("latin-1"))
            if match and match.group(1) != EMPTY_TRACE:
                return match.group(1)
    return None


def choose_trace_id(scope: Scope, forwarders: Iterable[Network]) -> str:
    if peer_is_trusted(scope, forwarders):
        found = forwarded_trace(scope)
        if found is not None:
            return found
    return secrets.token_hex(16)


def trace_id_for(request: Request) -> str:
    state: MutableMapping[str, Any] = request.scope.setdefault("state", {})
    found = state.get("trace_id")
    if isinstance(found, str):
        return found
    state["trace_id"] = secrets.token_hex(16)
    return str(state["trace_id"])


def harden_headers(headers: list[tuple[bytes, bytes]]) -> list[tuple[bytes, bytes]]:
    kept = [(name, value) for name, value in headers if name.lower() not in DROPPED]
    present = {name.lower() for name, _ in kept}
    for name, value in HARDENING_HEADERS.items():
        if name.lower().encode() not in present:
            kept.append((name.lower().encode(), value.encode()))
    return kept


class HardeningMiddleware:
    def __init__(self, app: ASGIApp, forwarders: tuple[Network, ...]) -> None:
        self.app = app
        self.forwarders = forwarders

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        scope.setdefault("state", {})["trace_id"] = choose_trace_id(scope, self.forwarders)

        async def hardened(message: Message) -> None:
            if message["type"] == "http.response.start":
                message["headers"] = harden_headers(list(message.get("headers", [])))
            await send(message)

        await self.app(scope, receive, hardened)


# Trace IDs taken only from a trusted forwarder, nosniff and no-store on every answer, server headers dropped.

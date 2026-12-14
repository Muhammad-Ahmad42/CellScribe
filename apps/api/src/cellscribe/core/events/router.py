import time
from collections.abc import Callable
from datetime import UTC, datetime
from functools import partial
from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Request
from starlette.responses import StreamingResponse
from starlette.types import Receive, Scope, Send

from cellscribe.core.access.workspace import WorkspaceContext, workspace_context
from cellscribe.core.events.broadcaster import Broadcaster, StreamLimitError
from cellscribe.core.events.stream import StreamPlan, event_stream
from cellscribe.core.problems import RATE_LIMITED, UNAVAILABLE, ProblemError

router = APIRouter(prefix="/v1/workspaces/{ws}/events", tags=["events"])
STREAM_HEADERS = {"Cache-Control": "no-store", "X-Accel-Buffering": "no"}
LIMIT_RETRY_SECONDS = "30"
LIMIT_DETAIL = "Too many open live streams. Close a tab and try again."


class EventStreamResponse(StreamingResponse):
    on_close: Callable[[], None] | None = None

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        try:
            await super().__call__(scope, receive, send)
        finally:
            closer = getattr(self.body_iterator, "aclose", None)
            if closer is not None:
                await closer()
            if self.on_close is not None:
                self.on_close()


def broadcaster_of(request: Request) -> Broadcaster:
    found = getattr(request.app.state, "events", None)
    if not isinstance(found, Broadcaster):
        raise ProblemError(UNAVAILABLE)
    return found


def ends_at(context: WorkspaceContext) -> float | None:
    expires = context.caller.claims.expires_at
    if expires is None:
        return None
    return time.monotonic() + (expires - datetime.now(UTC)).total_seconds()


@router.get(
    "",
    operation_id="streamEvents",
    response_class=EventStreamResponse,
    summary="Stream the workspace's live events",
    description=(
        "Server-Sent Events: an id and one LiveEvent per message, heartbeat comments, replay inside the "
        "5-minute window or reset. Any member; notification events reach only their person."
    ),
)
async def stream_events(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(workspace_context)],
    last_event_id_header: Annotated[str | None, Header(alias="Last-Event-ID", max_length=64)] = None,
    last_event_id: Annotated[str | None, Query(min_length=1, max_length=64)] = None,
) -> EventStreamResponse:
    broadcaster = broadcaster_of(request)
    try:
        subscription = await broadcaster.subscribe(context.workspace_id, context.user_id)
    except StreamLimitError as error:
        headers = {"Retry-After": LIMIT_RETRY_SECONDS}
        raise ProblemError(RATE_LIMITED, LIMIT_DETAIL, headers=headers) from error
    requested = last_event_id_header if last_event_id_header is not None else last_event_id
    plan = StreamPlan(broadcaster, subscription, context.sessions, requested, ends_at(context))
    response = EventStreamResponse(event_stream(plan), media_type="text/event-stream", headers=STREAM_HEADERS)
    response.on_close = partial(broadcaster.unsubscribe, subscription)
    return response


# GET /v1/workspaces/{ws}/events: any member's live stream, limited per person, never buffered.

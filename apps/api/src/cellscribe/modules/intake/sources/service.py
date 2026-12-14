from datetime import UTC, datetime
from typing import cast
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.intake.sources import repository
from cellscribe.modules.intake.sources.cursor import Position, decode_position, encode_position
from cellscribe.modules.intake.sources.repository import Locked
from cellscribe.modules.intake.sources.schemas import Source, SourcePage, SourceUpdate
from cellscribe.modules.intake.sources.state import stale_mark
from cellscribe.modules.intake.sources.view import source_view
from cellscribe.modules.intake.upload_source import ensure_upload_source

MAILBOX_SOURCE_NAME = "Watched mailbox"
NO_PAUSE = "Uploads can't be paused."
NO_ARRIVAL = "Only the mailbox has a usual arrival."


def can_manage(context: WorkspaceContext) -> bool:
    return Capability.SOURCES_MANAGE in context.capabilities


async def list_sources(context: WorkspaceContext, cursor: str | None, limit: int) -> SourcePage:
    after = decode_position(cursor)
    async with context.transaction() as session:
        rows = await repository.read_sources(session, after, limit + 1)
        zone = await repository.workspace_zone(session)
        fresh = await repository.freshness(session)
    now = datetime.now(UTC)
    shown = rows[:limit]
    last = shown[-1] if len(rows) > limit else None
    next_cursor = None
    if last is not None:
        position = Position(
            cast(int, last["rank"]), cast(datetime, last["created_at"]), cast(UUID, last["id"])
        )
        next_cursor = encode_position(position)
    data = [source_view(row, now, zone, can_manage(context)) for row in shown]
    return SourcePage(
        data=data,
        next_cursor=next_cursor,
        stale=stale_mark(fresh.last_file_at, fresh.usual_at, fresh.hours, now),
        partial=None,
    )


async def one_source(session: AsyncSession, context: WorkspaceContext, source_id: UUID) -> Source:
    rows = await repository.read_sources(session, None, 1, source_id)
    if not rows:
        raise ProblemError(NOT_FOUND)
    zone = await repository.workspace_zone(session)
    return source_view(rows[0], datetime.now(UTC), zone, can_manage(context))


def refuse(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


def check_kind(kind: str, update: SourceUpdate) -> None:
    if kind == "upload" and update.paused is not None:
        raise refuse("/paused", NO_PAUSE)
    if kind == "upload" and "usual_arrival" in update.model_fields_set:
        raise refuse("/usual_arrival", NO_ARRIVAL)


def next_pause(held: Locked, update: SourceUpdate, user: UUID) -> tuple[datetime | None, UUID | None]:
    if update.paused is False:
        return None, None
    if update.paused is True and held.paused_at is None:
        return datetime.now(UTC), user
    return held.paused_at, held.paused_by


async def apply_update(
    session: AsyncSession, context: WorkspaceContext, held: Locked, source_id: UUID, update: SourceUpdate
) -> None:
    paused_at, paused_by = next_pause(held, update, context.user_id)
    arrival = update.usual_arrival if "usual_arrival" in update.model_fields_set else held.usual_arrival
    flipped = (paused_at is None) != (held.paused_at is None)
    if not flipped and arrival == held.usual_arrival:
        return
    await repository.change_source(session, source_id, paused_at, paused_by, arrival)
    if flipped and held.mailbox_id is not None:
        to_state, from_state = ("paused", "connected") if paused_at else ("connected", "paused")
        await repository.move_mailbox(session, held.mailbox_id, from_state, to_state)
    detail = {
        "old": {"paused": held.paused_at is not None, "usual_arrival": held.usual_arrival},
        "new": {"paused": paused_at is not None, "usual_arrival": arrival},
    }
    await repository.record_update(session, source_id, detail)


async def update_source(
    context: WorkspaceContext, asked: RequestKey, expected: IfMatch, source_id: UUID, update: SourceUpdate
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        held = await repository.lock_source(session, source_id)
        if held is None:
            raise ProblemError(NOT_FOUND)
        require_match(expected, held.version)
        check_kind(held.kind, update)
        await apply_update(session, context, held, source_id, update)
        found = await one_source(session, context, source_id)
        return Answer(200, found, {"ETag": etag(found.version)})

    return await run_once(context, asked, work)


async def ensure_sources(session: AsyncSession) -> None:
    await ensure_upload_source(session)
    await repository.add_missing_mailbox_sources(session, MAILBOX_SOURCE_NAME)


# The sources' rules: the list, the change under If-Match, and the sources a new workspace starts with.

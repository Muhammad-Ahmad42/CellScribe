import base64
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.field.web import geometry, session_repository
from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.schemas_session import (
    LineString,
    SessionSample,
    SessionSamplePage,
    SessionTrack,
)
from cellscribe.modules.field.web.session_reads import opened
from cellscribe.modules.field.web.session_repository import SampleRow
from cellscribe.modules.field.web.session_view import reading


def encode_cursor(at: datetime, sample_id: UUID) -> str:
    raw = json.dumps({"at": at.isoformat(), "id": str(sample_id)}).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode_cursor(cursor: str | None) -> tuple[datetime, UUID] | None:
    if cursor is None:
        return None
    try:
        data = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        return datetime.fromisoformat(data["at"]), UUID(data["id"])
    except (ValueError, KeyError, TypeError) as error:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")]
        ) from error


def sample_view(row: SampleRow, places: list[CellPlace]) -> SessionSample:
    return SessionSample(at=row.taken_at, lat=row.lat, lon=row.lon, serving=reading(row.radio, places))


async def samples_page(
    context: WorkspaceContext, session_id: UUID, limit: int, cursor: str | None
) -> SessionSamplePage:
    after = decode_cursor(cursor)
    async with context.transaction() as session:
        _, _, places = await opened(session, context, session_id)
        total, _, _ = await session_repository.counts(session, session_id)
        rows = await session_repository.samples(session, session_id, after, limit + 1)
    shown = rows[:limit]
    last = shown[-1] if len(rows) > limit and shown else None
    return SessionSamplePage(
        data=[sample_view(row, places) for row in shown],
        next_cursor=None if last is None else encode_cursor(last.taken_at, last.id),
        total=total,
    )


async def track_of(context: WorkspaceContext, session_id: UUID) -> SessionTrack:
    async with context.transaction() as session:
        _, visit, _ = await opened(session, context, session_id)
        if visit.where_kind != "route":
            raise ProblemError(NOT_FOUND)
        fixes = await session_repository.track(session, session_id)
    line = geometry.simplified(fixes)
    return SessionTrack(
        session_id=session_id,
        distance_m=geometry.length_m(fixes),
        sample_count=len(fixes),
        line=LineString(type="LineString", coordinates=[[lon, lat] for lat, lon, _ in line]),
        times=[at for _, _, at in line],
    )


# K14's two route reads: readings in time order, 50 a page, and the line simplified for the map.

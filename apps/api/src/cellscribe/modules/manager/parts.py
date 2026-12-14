from typing import Any

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import Part, compose_part
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.manager.schemas import PartialMark, StaleMark


def meta(part: Part[Any]) -> dict[str, object]:
    return {"status": part.status, "checked_at": part.checked_at, "trace_id": part.trace_id}


def as_part(part: Part[Any], value: object) -> dict[str, object]:
    return {**meta(part), "value": value}


def failed_part(part: Part[Any]) -> dict[str, object]:
    return {**meta(part), "value": None}


async def _marks(context: WorkspaceContext) -> tuple[PartialMark | None, StaleMark | None]:
    async with context.transaction() as session:
        day = await analysis.latest_day(session)
        partial = None if day is None else await analysis.partial_mark(session, day)
        stale = await analysis.stale_mark(session)
    return (
        None if partial is None else PartialMark.model_validate(partial.model_dump()),
        None if stale is None else StaleMark.model_validate(stale.model_dump()),
    )


async def read_marks(context: WorkspaceContext, trace_id: str) -> tuple[PartialMark | None, StaleMark | None]:
    part = await compose_part("marks", lambda: _marks(context), trace_id)
    return part.value if part.value is not None else (None, None)


# What the three composed reads share: a part's meta, a failed part's body and the partial and stale marks.

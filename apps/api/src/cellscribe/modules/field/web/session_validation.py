from datetime import UTC, datetime
from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.field.web import change_reads, session_repository
from cellscribe.modules.field.web.change_view import FORMER_MEMBER, change_detail
from cellscribe.modules.field.web.session_repository import SessionHead
from cellscribe.modules.field.web.visit_repository import VisitRow

UNITS = {"download": "Mbps", "upload": "Mbps", "latency": "ms", "web": "s"}
Key = tuple[object, str]
Found = tuple[float | None, str, str]


def latest_by_point(rows: list[tuple[object, ...]], session_id: UUID) -> dict[Key, Found]:
    found: dict[Key, Found] = {}
    for owner, point_id, kind, value, unit, label in rows:
        if owner == session_id:
            number = None if value is None else float(cast(float, value))
            found[(point_id, str(kind))] = (number, str(unit or UNITS[str(kind)]), str(label or "Point"))
    return found


def point_line(key: Key, here: Found | None, there: Found | None, phase: str) -> dict[str, object]:
    before, after = (here, there) if phase == "before" else (there, here)
    low = before[0] if before else None
    high = after[0] if after else None
    label, unit = next((f[2], f[1]) for f in (here, there) if f is not None)
    difference = None if low is None or high is None else round(high - low, 3)
    return {
        "point": label,
        "test": key[1],
        "before": low,
        "after": high,
        "difference": difference,
        "unit": unit,
    }


def point_results(
    rows: list[tuple[object, ...]], this: UUID, other: UUID | None, phase: str
) -> list[dict[str, object]]:
    mine = latest_by_point(rows, this)
    theirs = {} if other is None else latest_by_point(rows, other)
    keys = sorted(set(mine) | set(theirs), key=lambda key: (str(key[0]), key[1]))
    return [point_line(key, mine.get(key), theirs.get(key), phase) for key in keys]


def other_ref(other: tuple[UUID, datetime, UUID] | None, names: dict[UUID, str]) -> dict[str, object] | None:
    if other is None:
        return None
    by = {"id": str(other[2]), "name": names.get(other[2], FORMER_MEMBER)}
    return {"id": str(other[0]), "at": other[1].isoformat(), "by": by}


async def validation_of(
    session: AsyncSession, head: SessionHead, visit: VisitRow, names: dict[UUID, str]
) -> dict[str, object] | None:
    phase = head.phase
    if visit.change_id is None or phase not in ("before", "after"):
        return None
    change = await change_reads.change_row(session, visit.change_id)
    if change is None:
        return None
    verdict = await change_reads.latest_verification(session, change.id)
    card = change_detail(change, verdict, None, datetime.now(UTC))
    opposite = "after" if phase == "before" else "before"
    other = await session_repository.other_session(session, change.id, opposite, head.id)
    rows = await session_repository.matches(session, [head.id, *([other[0]] if other else [])])
    ended = card.after_window_end
    return {
        "change": {"id": str(change.id), "summary": change.summary, "ticket_ref": change.ticket_ref},
        "phase": phase,
        "verdict_state": (card.verdict or {}).get("state"),
        "window_end": None if ended is None else ended.isoformat(),
        "verification": None if verdict is None else verification_ref(verdict),
        "other_session": other_ref(other, names),
        "points": point_results(rows, head.id, other[0] if other else None, phase),
    }


def verification_ref(verdict: change_reads.VerificationRow) -> dict[str, object]:
    return {"id": str(verdict.id), "verdict": verdict.verdict, "decided_at": verdict.decided_at.isoformat()}


# K14's change validation for a session: the change, the verdict state and each point before and after.

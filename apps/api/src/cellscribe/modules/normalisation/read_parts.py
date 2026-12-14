from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.intake.service import FileExpectation, file_expectations
from cellscribe.modules.normalisation import day_marks, health_repository, read_repository
from cellscribe.modules.normalisation.cursors import encode_row
from cellscribe.modules.normalisation.health_repository import DayScore
from cellscribe.modules.normalisation.load_files import duplicate_row, file_row
from cellscribe.modules.normalisation.load_schemas import LoadFile, RejectPage, WithheldAction
from cellscribe.modules.normalisation.load_texts import NO_COLUMN, NOT_ALLOWED, reject_text, roles_for
from cellscribe.modules.normalisation.read_repository import LoadRow

REJECT_PAGE = 25
MAX_DAYS = 366


def withheld(
    context: WorkspaceContext, wanted: Sequence[tuple[str, Capability]]
) -> tuple[list[str], list[WithheldAction]]:
    allowed = [name for name, need in wanted if need in context.capabilities]
    held = [
        WithheldAction(
            action=name, code="missing_capability", reason=NOT_ALLOWED[name], required_roles=roles_for(need)
        )
        for name, need in wanted
        if need not in context.capabilities
    ]
    return allowed, held


async def period_of(session: AsyncSession, row: LoadRow) -> tuple[date, date]:
    if row.first_day is not None and row.last_day is not None:
        return row.first_day, min(row.last_day, row.first_day + timedelta(days=MAX_DAYS))
    zone = await zone_on(session, row.received_at.astimezone(UTC).date())
    day = local_day(row.received_at, zone)
    return day, day


async def stamps_for(session: AsyncSession, first: date, last: date) -> dict[date, datetime]:
    stamps: dict[date, datetime] = {}
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        stamps[day] = day_start(day, await zone_on(session, day))
    return stamps


async def reject_page(
    session: AsyncSession, row_id: UUID, name: str, after: int = 0, count: int = REJECT_PAGE
) -> RejectPage:
    total = await read_repository.load_row(session, row_id)
    found = await read_repository.rejects_page(session, row_id, after, count + 1)
    shown = found[:count]
    data = [
        {
            "row": each.row_number,
            "column": each.column_name or NO_COLUMN,
            "reason": {"code": each.reason_code, "text": reject_text(each.reason_code, each.detail)},
        }
        for each in shown
    ]
    more = encode_row(shown[-1].row_number) if len(found) > count else None
    return RejectPage.model_validate(
        {
            "load_id": row_id,
            "file_name": name,
            "total": (total.rows_rejected or 0) if total else 0,
            "data": data,
            "next_cursor": more,
        }
    )


@dataclass(frozen=True)
class Facts:
    first: date
    last: date
    stamps: dict[date, datetime]
    files: list[LoadFile]
    duplicates: list[LoadFile]
    missing: list[LoadFile]
    items: list[FileExpectation]
    scores: dict[date, DayScore]
    counts: read_repository.FigureCounts
    expected: int | None
    threshold: int
    rejects: RejectPage | None


async def expectation_rows(
    session: AsyncSession, days: Sequence[date], now: datetime
) -> tuple[list[LoadFile], list[FileExpectation]]:
    rows: list[LoadFile] = []
    last: list[FileExpectation] = []
    for day in days:
        last = await file_expectations(session, day)
        rows += day_marks.missing_files(day, last, now, await zone_on(session, day))
    return rows, last


async def first_rejects(session: AsyncSession, row: LoadRow, files: Sequence[LoadFile]) -> RejectPage | None:
    for each in sorted(files, key=lambda found: found.load_id != row.id):
        if each.load_id is not None and (each.rows_rejected or 0) > 0:
            return await reject_page(session, each.load_id, each.file_name)
    return None


async def gather(session: AsyncSession, row: LoadRow, now: datetime) -> Facts:
    first, last = await period_of(session, row)
    stamps = await stamps_for(session, first, last)
    found = await read_repository.files_for(session, first, last, row.id)
    files = [file_row(each) for each in found]
    end = day_start(last + timedelta(days=1), await zone_on(session, last))
    dups = await read_repository.duplicates_between(session, stamps[first], end)
    missing, items = await expectation_rows(session, list(stamps), now)
    per_day = await read_repository.cells_by_day(session, stamps)
    expected = [value[1] for value in per_day.values() if value[1] is not None]
    return Facts(
        first=first,
        last=last,
        stamps=stamps,
        files=files,
        duplicates=[duplicate_row(each) for each in dups],
        missing=missing,
        items=items,
        scores=await health_repository.day_scores(session, list(stamps)),
        counts=await read_repository.figure_counts(session, list(stamps.values())),
        expected=max(expected) if expected else None,
        threshold=(await read_repository.settings(session))[0],
        rejects=await first_rejects(session, row, files),
    )


# The pieces of a load read: the period, day stamps, rejected rows, derived file rows and the facts gathered.

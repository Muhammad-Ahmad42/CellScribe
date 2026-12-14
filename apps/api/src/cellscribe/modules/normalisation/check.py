import asyncio
from collections.abc import Callable, Sequence
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import local_day, zone_on
from cellscribe.modules.normalisation import repository
from cellscribe.modules.normalisation.load_texts import NEW_CELL
from cellscribe.modules.normalisation.packs import pack_by_code
from cellscribe.modules.normalisation.reading import ReadingError, StagedFile, read_file
from cellscribe.modules.normalisation.staging import (
    STORED_REJECTS,
    CheckOutcome,
    ColumnMap,
    Reject,
    TestReason,
)

MONTHS_KEPT = 3
Transaction = Callable[[], AbstractAsyncContextManager[AsyncSession]]


@dataclass(frozen=True)
class Inspected:
    staged: StagedFile | None
    reason: TestReason | None
    rejects: tuple[Reject, ...] = ()
    rows_rejected: int = 0
    new_cells: tuple[str, ...] = field(default=())

    @property
    def outcome(self) -> CheckOutcome:
        staged = self.staged
        return CheckOutcome(
            reason=self.reason,
            rows_read=staged.rows_read if staged else 0,
            rows_rejected=self.rows_rejected,
            cells=len(staged.cells) if staged else 0,
            columns_unmapped=staged.columns_unmapped if staged else 0,
            first_day=staged.first_day if staged else None,
            last_day=staged.last_day if staged else None,
            rejects=self.rejects,
        )


def oldest_day(today: date) -> date:
    month = today.year * 12 + today.month - 1 - MONTHS_KEPT
    return date(month // 12, month % 12 + 1, 1) + timedelta(days=1)


def cell_header(column_map: ColumnMap) -> str | None:
    return next((each.header for each in column_map.columns if each.kind == "cell"), None)


def late_rejects(
    staged: StagedFile, bounds: tuple[int, int], unknown: frozenset[int], header: str | None
) -> list[Reject]:
    bad_days = {d for d in set(staged.days) if d > bounds[1] or d < bounds[0]}
    if not bad_days and not unknown:
        return []
    found: list[Reject] = []
    for row in range(len(staged)):
        if staged.cell_index[row] in unknown:
            found.append(Reject(staged.file_rows[row], header, "unknown_cell", NEW_CELL))
        elif staged.days[row] in bad_days:
            found.append(Reject(staged.file_rows[row], None, "outside_period", str(staged.day(row))))
    return found


def merged(staged: StagedFile, extra: Sequence[Reject]) -> tuple[tuple[Reject, ...], int]:
    ordered = sorted([*staged.rejects, *extra], key=lambda each: each.row_number)
    return tuple(ordered[:STORED_REJECTS]), staged.rows_rejected + len(extra)


async def today_in_zone(session: AsyncSession) -> date:
    now = datetime.now(UTC)
    return local_day(now, await zone_on(session, now.date()))


async def inspect_file(
    transaction: Transaction, path: Path, media_type: str, column_map: ColumnMap
) -> Inspected:
    try:
        staged = await asyncio.to_thread(read_file, path, media_type, column_map)
    except ReadingError as error:
        return Inspected(None, error.reason)
    async with transaction() as session:
        known = await repository.known_cells(session, staged.cells)
        today = await today_in_zone(session)
    new = tuple(name for name in staged.cells if name not in known)
    packless = pack_by_code(column_map.vendor_pack) is None
    unknown = frozenset(i for i, name in enumerate(staged.cells) if name not in known and packless)
    bounds = (oldest_day(today).toordinal(), today.toordinal())
    extra = await asyncio.to_thread(late_rejects, staged, bounds, unknown, cell_header(column_map))
    rejects, total = merged(staged, extra)
    return Inspected(staged, None, rejects, total, new)


async def check_file(
    transaction: Transaction, path: Path, media_type: str, column_map: ColumnMap
) -> CheckOutcome:
    return (await inspect_file(transaction, path, media_type, column_map)).outcome


# Reads a file and runs every load check (period, new cells with no vendor pack) without writing anything.

from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin


def midnight(day: date) -> datetime:
    return datetime.combine(day, time(0), tzinfo=UTC)


def add_cell(admin: Admin, workspace: UUID, name: str | None = None) -> int:
    row = admin.execute(
        "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
        "VALUES (%s, %s, 'NR', current_date - 400, current_date) RETURNING id",
        (workspace, name or f"cell-{uuid7()}"),
    ).fetchone()
    assert row is not None
    return int(str(row[0]))


def add_kpi(admin: Admin, workspace: UUID, slot: int, code: str, agg: str = "mean") -> None:
    admin.execute(
        "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg) "
        "VALUES (%s, %s, %s, %s, %s, 'higher', %s)",
        (workspace, slot, code, code, "%", agg),
    )


@dataclass(frozen=True)
class Cols:
    value: float | None
    flags: int = 0
    why: int | None = None


def add_day(admin: Admin, at: tuple[UUID, int], day: date, cols: Cols) -> None:
    workspace, cell = at
    why = None if cols.why is None else [cols.why]
    admin.execute(
        "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, flags, why) "
        "VALUES (%s, %s, %s, %s, %s::real[], %s, %s::smallint[])",
        (workspace, cell, midnight(day), uuid7(), [cols.value], cols.flags, why),
    )


def fill(admin: Admin, at: tuple[UUID, int], last: date, values: list[float | None]) -> None:
    for offset, value in enumerate(reversed(values)):
        add_day(admin, at, last - timedelta(days=offset), Cols(value))


def stored(admin: Admin, workspace: UUID, cell: int, slot: int = 1) -> tuple[object, ...] | None:
    row = admin.execute(
        "SELECT window_end, days_used, median, p10, p90, mad, hour_median FROM kpi.baseline "
        "WHERE workspace_id = %s AND cell_id = %s AND slot = %s",
        (workspace, cell, slot),
    ).fetchone()
    return None if row is None else tuple(row)


# Helpers for the baseline and series tests: cells, KPI definitions, daily values and the stored band.

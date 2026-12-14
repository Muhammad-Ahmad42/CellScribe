import asyncio
import hashlib
import json
from collections.abc import Awaitable, Callable, Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.ai.jobs import KINDS as AI_KINDS
from cellscribe.modules.analysis.jobs import KINDS
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database, sessions
from cellscribe.tests.integration.job_tools import work_once

ENQUEUE = "SELECT core.enqueue_job('analyse', CAST(:p AS jsonb), :d, NULL)"
CELL_DAY = (
    "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, num, den, flags) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, 0)"
)


@dataclass(frozen=True)
class Scene:
    workspace: UUID
    source: UUID
    cells: list[int]
    loads: dict[date, UUID]


def today() -> date:
    return datetime.now(UTC).date()


def stamp(day: date) -> datetime:
    return datetime(day.year, day.month, day.day, tzinfo=UTC)


def rates(cell: int, day: date, bad: bool) -> tuple[list[float], list[float], list[float]]:
    jitter = ((cell * 7 + day.toordinal()) % 5) * 0.1
    rrc, drop = (85.0, 6.0) if bad else (98.0 + jitter, 0.5 + jitter / 10)
    return [rrc, drop], [rrc * 10, drop * 10], [1000.0, 1000.0]


def add_load(admin: Admin, ws: UUID, source: UUID, day: date, state: str = "loaded") -> UUID:
    file_id, load_id = uuid7(), uuid7()
    digest = hashlib.sha256(file_id.bytes).digest()
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key, state) "
        "VALUES (%s, %s, %s, %s, 10, %s, 'k', %s)",
        (file_id, ws, source, f"KPI_{day}.csv", digest, "loaded" if state == "loaded" else "failed"),
    )
    admin.execute(
        "INSERT INTO intake.load (id, workspace_id, file_id, source_id, state, first_day, last_day, "
        "health_score, finished_at) VALUES (%s, %s, %s, %s, %s, %s, %s, 90, now())",
        (load_id, ws, file_id, source, state, day, day),
    )
    return load_id


def build_scene(
    database: Database,
    days: Sequence[date],
    bad: Mapping[date, Sequence[int]] | None = None,
    history: int = 20,
) -> Scene:
    bad = bad or {}
    with database.admin() as admin:
        ws = seed.workspace(admin, seed.organisation(admin))
        source = uuid7()
        admin.execute(
            "INSERT INTO intake.source (id, workspace_id, kind, name) VALUES (%s, %s, 'upload', 'Uploads')",
            (source, ws),
        )
        for slot, code, better in ((1, "rrc_setup_sr", "higher"), (2, "call_drop_rate", "lower")):
            admin.execute(
                "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg, alarm_at) "
                "VALUES (%s, %s, %s, %s, '%%', %s, 'ratio', %s)",
                (ws, slot, code, code, better, 97 if slot == 1 else 2),
            )
        cells = []
        for number in range(8):
            row = admin.execute(
                "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
                "VALUES (%s, %s, 'NR', current_date, current_date) RETURNING id",
                (ws, f"cell-{number}-{uuid7()}"),
            ).fetchone()
            assert row is not None
            cells.append(int(str(row[0])))
        loads = {day: add_load(admin, ws, source, day) for day in days}
        first = min(days) - timedelta(days=history)
        for offset in range((max(days) - first).days + 1):
            day = first + timedelta(days=offset)
            for cell in cells:
                val, num, den = rates(cell, day, cells.index(cell) in bad.get(day, ()))
                admin.execute(CELL_DAY, (ws, cell, stamp(day), next(iter(loads.values())), val, num, den))
    return Scene(ws, source, cells, loads)


def analysis_registry() -> JobRegistry:
    found = JobRegistry()
    for kind in (*KINDS, *AI_KINDS):
        found.register(kind)
    return found


def enqueue_handover(database: Database, scene: Scene, day: date) -> int:
    load = scene.loads[day]
    body = json.dumps({"load_id": str(load)})
    found = scalar(database, ENQUEUE, {"p": body, "d": f"analyse:{load}"}, As(workspace=scene.workspace))
    assert isinstance(found, int)
    return found


async def _drain(database: Database, limit: int, services: Mapping[str, object] | None = None) -> int:
    ran = 0
    while ran < limit and await work_once(database, analysis_registry(), services=services):
        ran += 1
    return ran


def drain(database: Database, limit: int = 30, services: Mapping[str, object] | None = None) -> int:
    return asyncio.run(_drain(database, limit, services))


async def _in_tx[T](
    database: Database, ws: UUID, work: Callable[[AsyncSession], Awaitable[T]], user: UUID | None
) -> T:
    async with sessions(database) as pool, open_transaction(pool, workspace_id=ws, user_id=user) as session:
        return await work(session)


def in_tx[T](
    database: Database, ws: UUID, work: Callable[[AsyncSession], Awaitable[T]], user: UUID | None = None
) -> T:
    return asyncio.run(_in_tx(database, ws, work, user))


def runs_of(database: Database, ws: UUID) -> list[tuple[Any, ...]]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT id, day, state, scope_kind, failed_step, superseded_by, version FROM analysis.run "
            "WHERE workspace_id = %s ORDER BY day, started_at, id",
            (ws,),
        ).fetchall()
    return [tuple(row) for row in rows]


def one(database: Database, statement: str, params: Sequence[object]) -> list[tuple[Any, ...]]:
    with database.admin() as admin:
        return [tuple(row) for row in admin.execute(statement, params).fetchall()]


# Helpers for the analysis tests: cells, loads and daily values, a worker pass and a tenant transaction.

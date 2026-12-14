import json
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key()
DAY = datetime.now(UTC).date() - timedelta(days=3)
KPIS = 10
HISTORY = 14
UNITS = {1: "failed", 2: "drops", 3: "users", 4: "failed"}
RUN = (
    "INSERT INTO analysis.run (id, workspace_id, kind, scope_kind, day, scope, model_versions, state, "
    "cell_count, started_at, finished_at) VALUES (%s, %s, 'daily', %s, %s, %s, '{}', 'done', %s, "
    "now() - %s::interval, now() - %s::interval)"
)
ISSUES = (
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, value, baseline, impact, "
    "rank, severity, band_low, band_high, failed, attempts, users, severity_reason, baseline_days, gap) "
    "SELECT gen_random_uuid(), %(ws)s, %(run)s, c.id, k.slot, %(day)s, 90 - (c.id %% 40), 99, "
    "((c.id * 7919 + k.slot * 104729) %% 10007) + 1, 1, 'minor', 95, 100, 100 + c.id %% 900, "
    "1000 + c.id, 50, 'baseline', 28, 3 "
    "FROM net.cell c CROSS JOIN generate_series(1, %(kpis)s) AS k(slot) "
    "WHERE c.workspace_id = %(ws)s AND c.id = ANY(%(cells)s) AND k.slot = ANY(%(slots)s) "
    "AND (c.id * 7 + k.slot) %% %(every)s = 0"
)
RANK = (
    "UPDATE analysis.issue i SET rank = r.pos, severity = CASE WHEN r.pos <= %(top)s THEN 'critical' "
    "WHEN r.pos <= %(mid)s THEN 'major' ELSE 'minor' END FROM (SELECT id, row_number() OVER "
    "(ORDER BY impact DESC, id) AS pos FROM analysis.issue WHERE workspace_id = %(ws)s "
    "AND run_id = %(run)s) r WHERE i.id = r.id AND i.workspace_id = %(ws)s"
)
CAUSES = (
    "INSERT INTO analysis.cause (id, workspace_id, issue_id, rank, family, code, probability, evidence) "
    "SELECT gen_random_uuid(), workspace_id, id, 1, 'transport', 'x2_link_fault', "
    "0.6 + (rank %% 30) / 100.0, "
    '\'{"line": "Shared on ring R-12"}\' FROM analysis.issue WHERE workspace_id = %s AND run_id = %s'
)


@dataclass(frozen=True)
class Volume:
    workspace: UUID
    headers: dict[str, str]
    day: date
    whole: UUID
    scoped: tuple[UUID, UUID]
    cells: int
    issues: int


def _cells(admin: Admin, workspace: UUID, count: int) -> list[int]:
    admin.execute(
        "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
        "SELECT %s, 'CELL_' || n, 'NR', current_date - 400, current_date FROM generate_series(1, %s) AS n",
        (workspace, count),
    )
    rows = admin.execute("SELECT id FROM net.cell WHERE workspace_id = %s ORDER BY id", (workspace,))
    return [int(str(row[0])) for row in rows.fetchall()]


def _kpis(admin: Admin, workspace: UUID) -> None:
    for slot in range(1, KPIS + 1):
        admin.execute(
            "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg, impact_unit) "
            "VALUES (%s, %s, %s, %s, '%%', 'higher', 'ratio', %s)",
            (workspace, slot, f"kpi_{slot}", f"KPI {slot}", UNITS.get(slot)),
        )


def _history(admin: Admin, workspace: UUID, cells: list[int]) -> None:
    for offset in range(1, HISTORY + 1):
        stamp = datetime.combine(DAY - timedelta(days=offset), datetime.min.time(), tzinfo=UTC)
        admin.execute(
            "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, flags) "
            "SELECT %s, c, %s, %s, ARRAY(SELECT 95 + (c %% 5) FROM generate_series(1, %s)), 0 "
            "FROM unnest(%s::int[]) AS c",
            (workspace, stamp, uuid7(), KPIS, cells),
        )


def _run(admin: Admin, workspace: UUID, kind: str, scope: dict[str, object], ago: int) -> UUID:
    found = uuid7()
    admin.execute(
        RUN, (found, workspace, kind, DAY, json.dumps(scope), 3000, f"{ago + 1} hours", f"{ago} hours")
    )
    return found


def _fill(admin: Admin, workspace: UUID, run: UUID, pick: tuple[list[int], list[int], int]) -> int:
    cells, slots, every = pick
    values = {"ws": workspace, "run": run, "day": DAY, "kpis": KPIS, "cells": cells, "slots": slots}
    admin.execute(ISSUES, {**values, "every": every})
    row = admin.execute(
        "SELECT count(*) FROM analysis.issue WHERE workspace_id = %s AND run_id = %s", (workspace, run)
    ).fetchone()
    total = int(str(row[0])) if row else 0
    top, mid = max(total // 50, 1), max(total // 5, 2)
    admin.execute(RANK, {"ws": workspace, "run": run, "top": top, "mid": mid})
    admin.execute(CAUSES, (workspace, run))
    return total


def _groups(admin: Admin, workspace: UUID, run: UUID, cells: list[int]) -> None:
    for index in range(30):
        group = uuid7()
        admin.execute(
            "INSERT INTO analysis.episode_group (id, workspace_id, run_id, name, severity, started_on, "
            "cell_count, impact, family, site_count, confidence_pct, kpi_slots) "
            "VALUES (%s, %s, %s, %s, 'major', %s, 10, 1, 'transport', 3, 80, '{1}')",
            (group, workspace, run, f"Ring R-{index}", DAY - timedelta(days=1)),
        )
        members = cells[index * 20 : index * 20 + 10]
        admin.execute(
            "WITH made AS (INSERT INTO analysis.episode (id, workspace_id, cell_id, slot, started_on, "
            "group_id) "
            "SELECT gen_random_uuid(), %s, i.cell_id, i.slot, %s, %s FROM analysis.issue i "
            "WHERE i.workspace_id = %s AND i.run_id = %s AND i.cell_id = ANY(%s) AND i.slot = 1 "
            "RETURNING id, cell_id, slot) "
            "UPDATE analysis.issue i SET episode_id = made.id, group_id = %s FROM made WHERE "
            "i.workspace_id = %s AND i.run_id = %s AND i.cell_id = made.cell_id AND i.slot = made.slot",
            (workspace, DAY - timedelta(days=1), group, workspace, run, members, group, workspace, run),
        )


def build_volume(database: Database, cell_count: int = 3000) -> Volume:
    with database.admin() as admin:
        workspace = seed.workspace(admin, seed.organisation(admin))
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, "engineer")
        _kpis(admin, workspace)
        cells = _cells(admin, workspace, cell_count)
        _history(admin, workspace, cells)
        whole = _run(admin, workspace, "day", {}, 4)
        first = _run(admin, workspace, "scoped", {"cell_ids": cells[:300]}, 2)
        second = _run(admin, workspace, "scoped", {"kpi_slots": [3]}, 1)
        total = _fill(admin, workspace, whole, (cells, list(range(1, KPIS + 1)), 5))
        _groups(admin, workspace, whole, cells)
        total += _fill(admin, workspace, first, (cells[:300], [1, 2, 3], 1))
        total += _fill(admin, workspace, second, (cells, [3], 3))
    headers = {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}
    return Volume(workspace, headers, DAY, whole, (first, second), cell_count, total)


# A generator of a realistic day for the speed test: cells, KPIs, history, three runs, groups and causes.

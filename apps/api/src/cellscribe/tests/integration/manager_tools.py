from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.ids import uuid7
from cellscribe.modules.manager import router as manager_router
from cellscribe.tests.integration.access_app import access_app, workspace_flag
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import KEY, headers_for

CELL_DAY = (
    "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, num, den, flags) "
    "VALUES (%s, %s, %s, %s, %s, NULL, NULL, 0)"
)
ISSUE = (
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, value, baseline, impact, "
    "rank, severity, users, failed) VALUES (%s, %s, %s, %s, %s, %s, 1, 2, 1, %s, %s, %s, %s)"
)


@dataclass(frozen=True)
class Scene:
    workspace: UUID
    manager: dict[str, str]
    manager_id: UUID
    viewer: dict[str, str]
    engineer: dict[str, str]
    engineer_id: UUID
    cells: list[int]

    def url(self, tail: str) -> str:
        return f"/v1/workspaces/{self.workspace}/manager/{tail}"


def yesterday() -> date:
    return datetime.now(UTC).date() - timedelta(days=1)


def midnight(day: date) -> datetime:
    return datetime(day.year, day.month, day.day, tzinfo=UTC)


def new_scene(database: Database, flag: bool = True) -> Scene:
    workspace = new_workspace(database)
    manager, manager_id = headers_for(database, workspace, "manager")
    viewer, _ = headers_for(database, workspace, "viewer")
    engineer, engineer_id = headers_for(database, workspace, "engineer")
    with database.admin() as admin:
        if flag:
            workspace_flag(admin, workspace, "manager_pages", True)
        admin.execute(
            "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg, target) "
            "VALUES (%s, 1, 'availability', 'Availability', '%%', 'higher', 'availability', 99.0)",
            (workspace,),
        )
        admin.execute(
            "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg) "
            "VALUES (%s, 2, 'call_drop_rate', 'Call drop rate', '%%', 'lower', 'ratio')",
            (workspace,),
        )
        cells = [add_cell(admin, workspace, number) for number in range(3)]
    return Scene(workspace, manager, manager_id, viewer, engineer, engineer_id, cells)


def add_cell(admin: Admin, workspace: UUID, number: int) -> int:
    row = admin.execute(
        "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
        "VALUES (%s, %s, 'NR', current_date, current_date) RETURNING id",
        (workspace, f"NR_{number}_{uuid7().hex[:6]}"),
    ).fetchone()
    assert row is not None
    return int(str(row[0]))


def add_availability(admin: Admin, scene: Scene, day: date, values: list[float]) -> None:
    for cell, value in zip(scene.cells, values, strict=False):
        admin.execute(CELL_DAY, (scene.workspace, cell, midnight(day), uuid7(), [value, 1.0]))


def add_run(admin: Admin, workspace: UUID, day: date, health: int | None = 92, state: str = "done") -> UUID:
    found = uuid7()
    admin.execute(
        "INSERT INTO analysis.run (id, workspace_id, kind, scope_kind, day, model_versions, state, "
        "health_score, finished_at) VALUES (%s, %s, 'daily', 'day', %s, '{}', %s, %s, now())",
        (found, workspace, day, state, health),
    )
    return found


@dataclass(frozen=True)
class IssueSpec:
    run: UUID
    day: date
    cell: int
    rank: int
    severity: str = "critical"
    slot: int = 2


def add_issue(admin: Admin, scene: Scene, spec: IssueSpec) -> UUID:
    found = uuid7()
    users, failed = 100 * spec.rank, 10 * spec.rank
    values = (
        found,
        scene.workspace,
        spec.run,
        spec.cell,
        spec.slot,
        spec.day,
        spec.rank,
        spec.severity,
        users,
        failed,
    )
    admin.execute(ISSUE, values)
    return found


def assign(admin: Admin, workspace: UUID, issue: UUID, owner: UUID | None, state: str = "assigned") -> None:
    admin.execute(
        "INSERT INTO workflow.issue_state (id, workspace_id, issue_id, state, owner_id) "
        "VALUES (%s, %s, %s, %s, %s)",
        (uuid7(), workspace, issue, state, owner),
    )


def add_approval(
    admin: Admin, workspace: UUID, waited: timedelta, decided: tuple[UUID, timedelta] | None = None
) -> None:
    requested = datetime.now(UTC) - waited
    if decided is None:
        admin.execute(
            "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash, "
            "requested_at) VALUES (%s, %s, 'note', %s, 'h', %s)",
            (uuid7(), workspace, uuid7(), requested),
        )
        return
    admin.execute(
        "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash, "
        "requested_at, status, decision, decided_by, decided_at) "
        "VALUES (%s, %s, 'note', %s, 'h', %s, 'decided', 'approved', %s, %s)",
        (uuid7(), workspace, uuid7(), requested, decided[0], requested + decided[1]),
    )


def add_waiting_note(admin: Admin, workspace: UUID, issue: UUID) -> None:
    packet = uuid7()
    admin.execute(
        "INSERT INTO ai.facts_packet (id, workspace_id, issue_id, facts, hash, owner_kind) "
        "VALUES (%s, %s, %s, '{}', 'h', 'issue')",
        (packet, workspace, issue),
    )
    admin.execute(
        "INSERT INTO ai.note (id, workspace_id, issue_id, facts_packet_id, state) "
        "VALUES (%s, %s, %s, %s, 'waiting')",
        (uuid7(), workspace, issue, packet),
    )


def manager_client(database: Database) -> Iterator[TestClient]:
    patch = pytest.MonkeyPatch()
    patch.setattr(registry, "EARLY_RELEASED", registry.EARLY_RELEASED | {Capability.MANAGER_VIEWS_READ})
    app = access_app(database, KEY)
    app.include_router(manager_router.router)
    try:
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found
    finally:
        patch.undo()


# Helpers for the manager tests: a workspace with a manager, a viewer and an engineer, and its rows.

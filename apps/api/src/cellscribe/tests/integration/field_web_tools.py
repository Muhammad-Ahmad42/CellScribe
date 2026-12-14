from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.authz import registry
from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.main import create_app
from cellscribe.modules.field.web import router as web_router
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.sources_tools import headers_for

START = datetime(2026, 11, 18, 5, 0, tzinfo=UTC)
CELL = (
    "INSERT INTO net.cell (workspace_id, site_id, name, rat, band, sector, pci, azimuth_deg, first_seen, "
    "last_seen) VALUES (%s, %s, %s, 'NR', 'n78', %s, %s, %s, '2026-11-01', '2026-11-17')"
)
DEVICE = (
    "INSERT INTO field.device (id, workspace_id, user_id, token_hash, model, os_version, app_version, "
    "platform) VALUES (%s, %s, %s, %s, 'Pixel 8', 'Android 14', '1.2.0', 'android')"
)
SESSION = (
    "INSERT INTO field.session (id, workspace_id, visit_id, device_id, state, started_at, ended_at, "
    "phone_model, os_version, app_version, upload_state) VALUES (%s, %s, %s, %s, 'finished', %s, %s, "
    "'Pixel 8', 'Android 14', '1.2.0', 'complete')"
)
POINT = (
    "INSERT INTO field.point (id, workspace_id, visit_id, session_id, point_id, kind, number, label, lat, "
    "lon, taken_at, accuracy_m) VALUES (%s, %s, %s, %s, %s, 'planned', 1, 'Point 1', 24.7, 46.66, %s, 6)"
)
SAMPLE = (
    "INSERT INTO field.sample (id, workspace_id, session_id, taken_at, lat, lon, tech, pci, band, rsrp, "
    "rsrq, sinr, point_id) VALUES (%s, %s, %s, %s, %s, %s, 'NR', 225, 'n78', -90, -11, 12, %s)"
)
RESULT = (
    "INSERT INTO field.test_result (id, workspace_id, session_id, kind, started_at, ended_at, point_id, "
    "value, unit, state) VALUES (%s, %s, %s, 'download', %s, %s, %s, 96.4, 'Mbps', 'done')"
)


@dataclass(frozen=True)
class Space:
    workspace: UUID
    planner: dict[str, str]
    site: UUID
    cells: list[int]
    plan: UUID
    engineer: UUID
    engineer_headers: dict[str, str]

    def path(self, tail: str) -> str:
        return f"/v1/workspaces/{self.workspace}/{tail}"


def keyed(headers: dict[str, str], key: str = "") -> dict[str, str]:
    return {**headers, "Idempotency-Key": key or uuid7().hex}


def web_client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        for name, value in tools.FIELD_ENV.items():
            patch.setenv(name, value)
        patch.setattr(registry, "is_released", tools.v1_released)
        app = create_app(Settings(environment="test", trusted_forwarders=()), tools.loader(database))
        app.include_router(web_router.router)
        with TestClient(app, raise_server_exceptions=False) as found:
            yield found


def seed_network(database: Database, workspace: UUID) -> tuple[UUID, list[int], UUID]:
    site, plan = uuid7(), uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO net.site (id, workspace_id, code, lat, lon) VALUES (%s, %s, '0412', 24.7, 46.66)",
            (site, workspace),
        )
        for sector, azimuth in ((1, 0), (2, 120)):
            admin.execute(CELL, (workspace, site, f"NR_0412_{sector}", sector, 224 + sector, azimuth))
        found = admin.execute("SELECT id FROM net.cell WHERE workspace_id = %s ORDER BY id", (workspace,))
        cells = [int(str(row[0])) for row in found.fetchall()]
        admin.execute(
            "INSERT INTO field.test_plan (id, workspace_id, name, steps) VALUES (%s, %s, 'Standard test', "
            '\'["download", "latency"]\')',
            (plan, workspace),
        )
    return site, cells, plan


def new_space(database: Database) -> Space:
    workspace, _ = tools.field_space(database)
    planner, _ = headers_for(database, workspace, "engineer")
    engineer, field_headers = tools.field_person(database, workspace)
    site, cells, plan = seed_network(database, workspace)
    return Space(workspace, planner, site, cells, plan, engineer, field_headers)


def plan_body(space: Space, assignee: UUID | None, **changes: object) -> dict[str, object]:
    due = datetime.now(UTC) + timedelta(hours=1)
    body: dict[str, object] = {
        "kind": "issue",
        "reason": "Open issue on NR_0412_2",
        "cell_ids": space.cells,
        "due_at": due.isoformat(),
        "assignee_id": None if assignee is None else str(assignee),
        "test_plan_id": str(space.plan),
        "where": "points",
        "change_id": None,
        "test_point_ids": [],
    }
    return {**body, **changes}


def seed_readings(admin: Admin, space: Space, visit: UUID, session_id: UUID) -> None:
    point = uuid7()
    admin.execute(POINT, (uuid7(), space.workspace, visit, session_id, point, START))
    for minute in range(5):
        at, lat = START + timedelta(minutes=minute), 24.7 + minute * 0.001
        admin.execute(SAMPLE, (uuid7(), space.workspace, session_id, at, lat, 46.66, point))
    admin.execute(RESULT, (uuid7(), space.workspace, session_id, START, START + timedelta(seconds=20), point))


def seed_session(database: Database, space: Space, visit: UUID, where: str = "points") -> UUID:
    session_id, device = uuid7(), uuid7()
    with database.admin() as admin:
        admin.execute("UPDATE field.visit SET where_kind = %s WHERE id = %s", (where, visit))
        token = uuid7().bytes + uuid7().bytes
        admin.execute(DEVICE, (device, space.workspace, space.engineer, token))
        end = START + timedelta(minutes=30)
        admin.execute(SESSION, (session_id, space.workspace, visit, device, START, end))
        seed_readings(admin, space, visit, session_id)
    return session_id


def planned_visit(client: TestClient, space: Space, assignee: UUID | None) -> str:
    made = client.post(space.path("visits"), headers=keyed(space.planner), json=plan_body(space, assignee))
    assert made.status_code == 201, made.text
    return str(made.json()["id"])


# Helpers for the field web tests: a workspace with a site, cells and a plan, plan bodies, a session.

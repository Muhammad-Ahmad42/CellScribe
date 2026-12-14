from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration.harness import Database

NOW = datetime(2026, 11, 18, 5, 0, tzinfo=UTC)


@dataclass(frozen=True)
class Phone:
    workspace: UUID
    user: UUID
    admin_headers: dict[str, str]
    token: str
    visit: UUID
    plan: UUID
    point: UUID

    def headers(self, key: str = "") -> dict[str, str]:
        return {**tools.device_headers(self.token), "Idempotency-Key": key or uuid7().hex}

    def path(self, tail: str) -> str:
        return f"/v1/workspaces/{self.workspace}/{tail}"


def seed_visit(database: Database, workspace: UUID, user: UUID) -> tuple[UUID, UUID, UUID]:
    site, plan, visit, point = uuid7(), uuid7(), uuid7(), uuid7()
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO net.site (id, workspace_id, code, lat, lon) VALUES (%s, %s, '0412', 24.7, 46.66)",
            (site, workspace),
        )
        admin.execute(
            "INSERT INTO net.cell (workspace_id, site_id, name, rat, band, sector, pci, azimuth_deg, "
            "first_seen, last_seen) VALUES (%s, %s, 'NR_0412_1', 'NR', 'n78', 1, 225, 0, "
            "'2026-11-01', '2026-11-17')",
            (workspace, site),
        )
        cell = admin.execute("SELECT id FROM net.cell WHERE workspace_id = %s", (workspace,)).fetchone()
        assert cell is not None
        admin.execute(
            "INSERT INTO field.test_plan (id, workspace_id, name) VALUES (%s, %s, 'Standard test')",
            (plan, workspace),
        )
        admin.execute(
            "INSERT INTO field.visit (id, workspace_id, assignee_id, title, site_id, cell_ids, state, "
            "due_at, kind, reason, test_plan_id, tests, created_at) VALUES (%s, %s, %s, 'Visit', %s, %s, "
            "'assigned', %s, 'issue', 'Open issue on NR_0412_1', %s, ARRAY['download', 'latency'], "
            "now() - interval '1 day')",
            (visit, workspace, user, site, [cell[0]], NOW + timedelta(hours=2), plan),
        )
        admin.execute(
            "INSERT INTO field.point (id, workspace_id, visit_id, point_id, kind, number, label, lat, lon, "
            "radius_m) VALUES (%s, %s, %s, %s, 'planned', 1, 'Point 1', 24.7, 46.66, 50)",
            (uuid7(), workspace, visit, point),
        )
    return plan, visit, point


def enrolled_with_visit(client: TestClient, database: Database) -> Phone:
    workspace, admin_headers = tools.field_space(database)
    user, field_headers = tools.field_person(database, workspace)
    code = tools.issue(client, workspace, admin_headers, user).json()["code"]
    token = tools.new_token()
    assert tools.enrol(client, field_headers, code, token).status_code == 201
    plan, visit, point = seed_visit(database, workspace, user)
    return Phone(workspace, user, admin_headers, token, visit, plan, point)


def session_body(phone: Phone, session_id: UUID, samples: int, results: int) -> dict[str, object]:
    return {
        "id": str(session_id),
        "visit_id": str(phone.visit),
        "plan_id": str(phone.plan),
        "started_at": NOW.isoformat(),
        "ended_at": (NOW + timedelta(minutes=30)).isoformat(),
        "device": {"model": "Pixel 8", "os": "Android 14", "app_version": "1.2.0"},
        "server": None,
        "battery": {"start_pct": 94, "end_pct": 88},
        "nr_reporting": "full",
        "points": [
            {
                "id": str(phone.point),
                "kind": "planned",
                "number": 1,
                "label": "Point 1",
                "taken_at": NOW.isoformat(),
                "lat": 24.7,
                "lon": 46.66,
                "accuracy_m": 6,
                "distance_m": 4,
            }
        ],
        "expected": {"samples": samples, "results": results},
    }


def sample(point: UUID | None, at: datetime) -> dict[str, object]:
    return {
        "id": str(uuid7()),
        "taken_at": at.isoformat(),
        "lat": 24.7,
        "lon": 46.66,
        "accuracy_m": 5,
        "speed_mps": 0,
        "point_id": str(point) if point else None,
        "rat": "NR",
        "mode": "sa",
        "serving": {
            "cell_identity": "4182001",
            "pci": 225,
            "band": "n78",
            "arfcn": 636666,
            "tac": 1204,
            "rsrp_dbm": -88,
            "rsrq_db": -11,
            "sinr_db": 14,
            "csi_rsrp_dbm": -86,
            "csi_rsrq_db": -10,
            "csi_sinr_db": 15,
            "cqi": None,
            "timing_advance": 7,
        },
        "neighbours": [
            {"rat": "NR", "pci": 226, "band": "n78", "arfcn": 636666, "rsrp_dbm": -95, "rsrq_db": -13}
        ],
    }


def result(point: UUID | None, at: datetime) -> dict[str, object]:
    return {
        "id": str(uuid7()),
        "point_id": str(point) if point else None,
        "cycle": 1,
        "test": "download",
        "started_at": at.isoformat(),
        "ended_at": (at + timedelta(seconds=15)).isoformat(),
        "value": 236,
        "unit": "Mbps",
        "jitter_ms": None,
        "state": "done",
        "stop_reason": None,
        "server_id": None,
        "lat": 24.7,
        "lon": 46.66,
        "replaced_by": None,
    }


# Helpers for the phone's server-side tests: an enrolled phone with an assigned visit, and request bodies.

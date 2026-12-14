from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.ids import uuid7
from cellscribe.modules.changes.jobs import run_verification
from cellscribe.tests.integration.analysis_tools import in_tx
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.network_tools import CHANGE_DAY, Rig

BEFORE = {CHANGE_DAY - timedelta(days=back): [0, 1, 2] for back in (1, 2, 3)}
DONE_AT = datetime(CHANGE_DAY.year, CHANGE_DAY.month, CHANGE_DAY.day, 12, tzinfo=UTC)


def form(rig: Rig, **changes: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "summary": "Tilt +2 on the north sector",
        "cell_ids": rig.scene.cells[:3],
        "status": "done",
        "done_at": DONE_AT.isoformat(),
        "planned_at": None,
        "window_days": 3,
        "rollback": "Set the tilt back.",
        "ticket_ref": "CR-2304",
        "target_kpi": "rrc_setup_sr",
    }
    return {**body, **changes}


def post(client: TestClient, rig: Rig, path: str, body: Any, who: str = "engineer") -> Response:
    headers = {**getattr(rig, who), "Idempotency-Key": uuid7().hex}
    return client.post(f"{rig.base}{path}", headers=headers, json=body)


def verify(database: Database, rig: Rig, change_id: str, again: bool = False) -> UUID | None:
    made = in_tx(database, rig.scene.workspace, lambda s: run_verification(s, UUID(change_id), again))
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET done_at = now() WHERE workspace_id = %s AND kind = 'verify_change' "
            "AND payload ->> 'change_id' = %s AND done_at IS NULL",
            (rig.scene.workspace, change_id),
        )
    return made


def register(client: TestClient, rig: Rig, **changes: Any) -> dict[str, Any]:
    made = post(client, rig, "/changes", form(rig, **changes))
    assert made.status_code == 201, made.text
    body: dict[str, Any] = made.json()
    return body


def accept(
    client: TestClient, rig: Rig, verification: str, match: str | None, who: str = "engineer"
) -> Response:
    headers = {**getattr(rig, who), "Idempotency-Key": uuid7().hex}
    if match is not None:
        headers["If-Match"] = match
    return client.post(f"{rig.base}/verifications/{verification}/acceptance", headers=headers)


# Helpers for the change tests: the register form, an idempotent post, a registered change and an acceptance.

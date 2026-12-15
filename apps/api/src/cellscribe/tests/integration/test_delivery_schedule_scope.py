from datetime import UTC, datetime, time, timedelta
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.delivery_tools import (
    DAY,
    Setup,
    analyse,
    drain,
    prepare,
    services,
    with_storage,
)
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY

pytestmark = pytest.mark.integration
ISSUES = "SELECT (structure -> 'counts' ->> 'issues')::int FROM delivery.report WHERE schedule_id = %s"


def body(setup: Setup, groups: list[str] | None, name: str) -> dict[str, object]:
    return {
        "name": name,
        "cadence": "daily",
        "weekday": None,
        "month_day": None,
        "at_local": "07:00",
        "group_ids": groups,
        "kpi_slots": None,
        "recipient_list_id": str(setup.list_id),
        "formats": ["pdf"],
        "pdf_theme": "light",
        "wait_source_ids": [],
        "wait_minutes": 0,
    }


def run_schedule(database: Database, root: Path, schedule: str) -> int:
    with database.admin() as conn:
        conn.execute(
            "UPDATE delivery.schedule SET next_due_at = %s WHERE id = %s",
            (datetime.combine(DAY + timedelta(days=1), time(12), tzinfo=UTC), schedule),
        )
        conn.execute(
            "SELECT core.insert_job(workspace_id, workspace_id::text, 'schedule_due', "
            "jsonb_build_object('schedule_id', id, 'due_at', next_due_at), 'sd:' || id, now()) "
            "FROM delivery.schedule WHERE id = %s",
            (schedule,),
        )
    drain(database, services(root, FakeSender()))
    return int(one(database, ISSUES, (schedule,))[0][0])


def test_a_schedule_scoped_to_an_empty_group_reports_no_issues_and_an_open_one_reports_them(
    database: Database, tmp_path: Path
) -> None:
    setup = prepare(database)
    analyse(database, setup, services(tmp_path, FakeSender()))
    group = uuid4()
    with database.admin() as conn:
        conn.execute(
            "INSERT INTO net.cell_group (id, workspace_id, kind, name) VALUES (%s, %s, 'custom', 'Nobody')",
            (group, setup.scene.workspace),
        )
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, tmp_path)
        headers = {**setup.admin, "Idempotency-Key": str(uuid4())}
        wide = client.post(f"{setup.base}/schedules", json=body(setup, None, "Wide"), headers=headers)
        headers = {**setup.admin, "Idempotency-Key": str(uuid4())}
        narrow = client.post(
            f"{setup.base}/schedules", json=body(setup, [str(group)], "Narrow"), headers=headers
        )
    assert wide.status_code == 201, wide.text
    assert narrow.status_code == 201, narrow.text
    assert run_schedule(database, tmp_path, wide.json()["id"]) > 0
    assert run_schedule(database, tmp_path, narrow.json()["id"]) == 0


# A schedule's scope reaches the report: a group with no cells is empty, no scope gives the issues.

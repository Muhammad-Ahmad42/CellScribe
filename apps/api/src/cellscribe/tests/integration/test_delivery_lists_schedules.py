from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.delivery_tools import Setup, analyse, drain, prepare, services, with_storage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY, headers_for

pytestmark = pytest.mark.integration
Rig = tuple[Setup, TestClient, Path, FakeSender, dict[str, str]]


def key() -> dict[str, str]:
    return {"Idempotency-Key": str(uuid4())}


@pytest.fixture(scope="module")
def rig(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Rig]:
    root = tmp_path_factory.mktemp("lists")
    setup = prepare(database)
    sender = FakeSender()
    analyse(database, setup, services(root, sender))
    second, _ = headers_for(database, setup.scene.workspace, "workspace_admin")
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, root)
        yield setup, client, root, sender, second


def test_a_report_with_a_list_was_sent_to_the_list(rig: Rig) -> None:
    _, _, _, sender, _ = rig
    assert len(sender.sent) == 1


def test_a_new_list_waits_for_another_admin_and_applies_on_approval(rig: Rig, database: Database) -> None:
    setup, client, root, _, second = rig
    body = {"name": "Field", "audience": "internal", "members": [{"address": "a@example.com", "name": None}]}
    made = client.post(f"{setup.base}/recipient-lists", json=body, headers={**setup.admin, **key()})
    assert made.status_code == 201, made.text
    change = made.json()["change"]
    assert made.json()["status"] == "waiting_for_approval"
    assert "withdraw" in change["allowed_actions"]
    outside = {**body, "name": "Other", "members": [{"address": "x@elsewhere.org", "name": None}]}
    assert (
        client.post(
            f"{setup.base}/recipient-lists", json=outside, headers={**setup.admin, **key()}
        ).status_code
        == 422
    )
    deciding = {"decision": "approved", "content_hash": change["content_hash"]}
    own = client.post(
        f"{setup.base}/approvals/{change['approval']['id']}/decision",
        json=deciding,
        headers={**setup.admin, **key()},
    )
    assert own.status_code == 403
    done = client.post(
        f"{setup.base}/approvals/{change['approval']['id']}/decision",
        json=deciding,
        headers={**second, **key()},
    )
    assert done.status_code == 200, done.text
    drain(database, services(root, FakeSender()))
    shown = client.get(f"{setup.base}/recipient-lists/{made.json()['id']}", headers=setup.admin).json()
    assert shown["status"] == "approved"
    assert shown["member_count"] == 1
    assert shown["change"] is None


def test_a_schedule_makes_a_report_job(rig: Rig, database: Database) -> None:
    setup, client, root, _, _ = rig
    body = {
        "name": "Daily",
        "cadence": "daily",
        "weekday": None,
        "month_day": None,
        "at_local": "07:00",
        "group_ids": None,
        "kpi_slots": None,
        "recipient_list_id": str(setup.list_id),
        "formats": ["pdf"],
        "pdf_theme": "light",
        "wait_source_ids": [],
        "wait_minutes": 0,
    }
    made = client.post(f"{setup.base}/schedules", json=body, headers={**setup.admin, **key()})
    assert made.status_code == 201, made.text
    with database.admin() as conn:
        conn.execute("UPDATE delivery.schedule SET next_due_at = now() - interval '1 minute'")
    with database.admin() as conn:
        conn.execute(
            "SELECT core.insert_job(workspace_id, workspace_id::text, 'schedule_due', "
            "jsonb_build_object('schedule_id', id, 'due_at', next_due_at), 'sd:' || id, now()) "
            "FROM delivery.schedule"
        )
    drain(database, services(root, FakeSender()))
    found = one(database, "SELECT kind, schedule_id FROM delivery.report WHERE schedule_id IS NOT NULL", ())
    assert len(found) == 1
    assert found[0][0] == "daily"


def test_the_notifications_list_answers_and_reading_works(rig: Rig) -> None:
    setup, client, _, _, _ = rig
    listed = client.get(f"{setup.base}/notifications", headers=setup.admin)
    assert listed.status_code == 200, listed.text
    assert {each["kind"] for each in listed.json()["data"]} >= {"report_sent"}
    before = client.get(f"{setup.base}/notifications/unread-count", headers=setup.admin).json()["count"]
    first = listed.json()["data"][0]["id"]
    assert (
        client.post(f"{setup.base}/notifications/{first}/read", headers=key() | setup.admin).status_code
        == 204
    )
    after = client.get(f"{setup.base}/notifications/unread-count", headers=setup.admin).json()["count"]
    assert after == before - 1


# Delivery's lists, schedules and notifications: approval of a list, a due schedule and the own-items list.

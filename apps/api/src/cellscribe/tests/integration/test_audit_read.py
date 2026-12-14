from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.approval_tools import Desk, new_client, new_desk
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def test_audit_read_lists_one_event_the_chain_and_the_export(client: TestClient, desk: Desk) -> None:
    page = client.get(f"{desk.base}/audit", params={"limit": 2}, headers=desk.manager)
    assert page.status_code == 200, page.text
    body = page.json()
    assert body["total"] >= 3
    assert len(body["data"]) == 2
    assert body["next_cursor"]
    seq = body["data"][0]["seq"]
    later = client.get(f"{desk.base}/audit", params={"cursor": body["next_cursor"]}, headers=desk.manager)
    assert all(each["seq"] < body["data"][-1]["seq"] for each in later.json()["data"])
    one = client.get(f"{desk.base}/audit/{seq}", headers=desk.manager)
    assert one.status_code == 200
    assert len(one.json()["hash"]) == 64
    assert client.get(f"{desk.base}/audit/99999999", headers=desk.manager).status_code == 404
    assert client.get(f"{desk.base}/audit", params={"kind": "nope"}, headers=desk.manager).status_code == 422
    chain = client.get(f"{desk.base}/audit/chain", headers=desk.manager).json()
    assert chain["first_seq"] == 1
    assert chain["allowed_actions"] == []
    assert chain["check_running"] is False
    csv = client.get(f"{desk.base}/audit/export", headers=desk.manager)
    assert csv.status_code == 200
    assert csv.text.startswith("Event,Time (UTC)")
    assert "attachment" in csv.headers["content-disposition"]
    exported = client.get(f"{desk.base}/audit", params={"kind": "admin"}, headers=desk.manager).json()
    assert any(each["label"] == "Audit log exported" for each in exported["data"])


def test_audit_verify_needs_the_capability_then_runs_one_check_at_a_time(
    client: TestClient, database: Database, desk: Desk
) -> None:
    refused = client.post(f"{desk.base}/audit/verify", headers={**desk.manager, "Idempotency-Key": "k1"})
    assert refused.status_code == 403
    admin, _ = headers_for(database, desk.scene.workspace, "workspace_admin")
    started = client.post(f"{desk.base}/audit/verify", headers={**admin, "Idempotency-Key": "k2"})
    assert started.status_code == 202, started.text
    assert started.json()["job"]["id"]
    again = client.post(f"{desk.base}/audit/verify", headers={**admin, "Idempotency-Key": "k3"})
    assert again.status_code == 409
    assert again.json()["type"] == "/problems/check-running"


# The audit reads: pages by keyset, one event, the chain, the CSV and the check with its 403 and 409.

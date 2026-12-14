from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.changes_tools import BEFORE, DONE_AT, accept, form, post, register, verify
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.network_tools import DAY, Rig, build_rig, client_for

pytestmark = pytest.mark.integration
AUDIT = "SELECT action FROM audit.event WHERE workspace_id = %s AND action = %s"


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with client_for(database) as found:
        yield found


@pytest.fixture(scope="module")
def rig(database: Database) -> Rig:
    return build_rig(database, BEFORE, [DAY])


def test_registering_a_change_answers_201_replays_by_key_and_writes_the_audit_event(
    client: TestClient, rig: Rig, database: Database
) -> None:
    sent = {**rig.engineer, "Idempotency-Key": uuid7().hex}
    first = client.post(f"{rig.base}/changes", headers=sent, json=form(rig))
    again = client.post(f"{rig.base}/changes", headers=sent, json=form(rig))
    assert (first.status_code, again.status_code, again.headers["idempotent-replayed"]) == (201, 201, "true")
    body = first.json()
    assert again.json()["id"] == body["id"]
    assert (body["status"], body["verdict_state"], body["cell_count"]) == ("done", "checking", 3)
    assert (body["origin"], body["window_days"], body["rollback"]) == ("workspace", 3, "Set the tilt back.")
    assert body["target_kpi"]["code"] == "rrc_setup_sr"
    assert body["after_window_end"] == (DONE_AT + timedelta(days=3)).isoformat().replace("+00:00", "Z")
    assert body["registered_by"]["name"].startswith("Person")
    fresh = datetime.now(UTC) - timedelta(minutes=1)
    waiting = register(client, rig, summary="Just done", done_at=fresh.isoformat())
    assert (waiting["verdict_state"], waiting["running"]) == ("waiting_for_window", None)
    with database.admin() as admin:
        rows = admin.execute(AUDIT, (rig.scene.workspace, "change.registered")).fetchall()
        jobs = admin.execute(
            "SELECT count(*) FROM core.job WHERE workspace_id = %s AND kind = 'verify_change' "
            "AND payload ->> 'change_id' = %s",
            (rig.scene.workspace, body["id"]),
        ).fetchone()
    assert len(rows) >= 2
    assert jobs is not None
    assert jobs[0] == 1


def test_a_change_the_form_cannot_take_answers_422_with_the_field_and_registers_nothing(
    client: TestClient, rig: Rig
) -> None:
    missing = post(client, rig, "/changes", form(rig, cell_ids=[rig.scene.cells[0], 999_999]))
    assert missing.status_code == 422
    error = missing.json()["errors"][0]
    assert (error["pointer"], error["code"]) == ("/cell_ids/1", "unknown_cells")
    unknown = post(client, rig, "/changes", form(rig, target_kpi="no_such_kpi"))
    assert unknown.json()["errors"][0]["code"] == "unknown_kpi"
    assert post(client, rig, "/changes", form(rig, done_at=None)).json()["errors"][0]["pointer"] == "/done_at"
    future = DONE_AT + timedelta(days=30)
    late = post(client, rig, "/changes", form(rig, done_at=future.isoformat()))
    assert late.json()["errors"][0]["detail"] == "can't be in the future"
    planned = post(
        client, rig, "/changes", form(rig, status="planned", done_at=None, planned_at=future.isoformat())
    )
    assert (planned.status_code, planned.json()["verdict_state"]) == (201, "waiting_for_window")
    assert post(client, rig, "/changes", form(rig, window_days=31)).status_code == 422


def test_the_list_pages_by_verdict_chips_and_a_viewer_may_read_but_not_register(
    client: TestClient, rig: Rig
) -> None:
    register(client, rig, summary="Second change")
    page = client.get(f"{rig.base}/changes?limit=1", headers=rig.viewer).json()
    assert (len(page["data"]), page["allowed_actions"]) == (1, [])
    assert page["withheld_actions"][0]["action"] == "register"
    assert page["counts"]["all"] == page["total"] >= 3
    rest = client.get(f"{rig.base}/changes?limit=200&cursor={page['next_cursor']}", headers=rig.viewer).json()
    assert len(rest["data"]) == page["total"] - 1
    waiting = client.get(f"{rig.base}/changes?verdict=waiting", headers=rig.engineer).json()
    assert waiting["total"] == page["counts"]["waiting"]
    assert client.get(f"{rig.base}/changes?verdict=pass", headers=rig.engineer).json()["total"] == 0
    refused = post(client, rig, "/changes", form(rig), who="viewer")
    assert (refused.status_code, refused.json()["type"]) == (403, "/problems/forbidden")


def test_the_verdict_job_compares_the_windows_and_the_change_reads_it_back(
    client: TestClient, rig: Rig, database: Database
) -> None:
    change = register(client, rig, summary="Repair that should pass")
    made = verify(database, rig, change["id"])
    assert made is not None
    detail = client.get(f"{rig.base}/changes/{change['id']}", headers=rig.engineer).json()
    assert (detail["verdict_state"], len(detail["verifications"]), detail["running"]) == ("pass", 1, None)
    one = client.get(f"{rig.base}/verifications/{made}", headers=rig.engineer)
    assert (one.status_code, one.headers["etag"]) == (200, '"1"')
    body = one.json()
    target = body["kpis"][0]
    assert (target["kpi"]["code"], target["role"], target["result"]) == ("rrc_setup_sr", "target", "improved")
    assert target["test"] == "two_proportion"
    assert target["samples"]["unit"] == "attempts"
    assert target["after"] > target["before"]
    assert (body["verdict"], body["latest"], body["allowed_actions"]) == ("pass", True, ["accept", "rerun"])
    assert body["before_range"]["from"] < body["before_range"]["to"] <= body["after_range"]["from"]
    assert {row["cell"]["id"] for row in body["cells"]} == {change["cells"][i]["id"] for i in range(3)}
    assert body["series"][0]["points"][0]["window"] == "before"
    assert body["counts"]["kpis"] == 2
    listed = client.get(f"{rig.base}/changes?verdict=pass", headers=rig.engineer).json()
    assert change["id"] in [each["id"] for each in listed["data"]]
    assert verify(database, rig, change["id"]) is None


def test_accepting_a_verdict_needs_the_current_version_and_the_right_role(
    client: TestClient, rig: Rig, database: Database
) -> None:
    change = register(client, rig, summary="To accept")
    made = str(verify(database, rig, change["id"]))
    assert accept(client, rig, made, None).status_code == 428
    assert accept(client, rig, made, '"7"').status_code == 412
    assert accept(client, rig, made, '"1"', "viewer").status_code == 403
    done = accept(client, rig, made, '"1"')
    assert (done.status_code, done.headers["etag"]) == (200, '"2"')
    assert done.json()["accepted"]["by"]["name"].startswith("Person")
    assert done.json()["allowed_actions"] == ["rerun"]
    assert accept(client, rig, made, '"1"').status_code == 412
    assert accept(client, rig, made, '"2"').status_code == 403
    detail = client.get(f"{rig.base}/changes/{change['id']}", headers=rig.engineer).json()
    assert detail["accepted"]["by"]["id"] == done.json()["accepted"]["by"]["id"]
    with database.admin() as admin:
        rows = admin.execute(AUDIT, (rig.scene.workspace, "verification.accepted")).fetchall()
    assert len(rows) >= 1


def test_running_a_comparison_again_queues_a_job_refuses_a_second_and_keeps_the_old_verdict(
    client: TestClient, rig: Rig, database: Database
) -> None:
    planned = register(
        client,
        rig,
        summary="Not done yet",
        status="planned",
        done_at=None,
        planned_at=(DONE_AT + timedelta(days=90)).isoformat(),
    )
    assert post(client, rig, f"/changes/{planned['id']}/verifications", None).status_code == 403
    change = register(client, rig, summary="To run again")
    cid = change["id"]
    first = str(verify(database, rig, cid))
    queued = post(client, rig, f"/changes/{cid}/verifications", None)
    assert queued.status_code == 202, queued.text
    job = queued.json()["job"]["id"]
    assert client.get(f"{rig.base}/changes/{cid}", headers=rig.engineer).json()["running"]["job"]["id"] == job
    running = post(client, rig, f"/changes/{cid}/verifications", None)
    assert (running.status_code, running.json()["type"]) == (409, "/problems/verification-running")
    second = verify(database, rig, cid, True)
    with database.admin() as admin:
        admin.execute("UPDATE core.job SET done_at = now() WHERE id = %s", (int(job),))
    detail = client.get(f"{rig.base}/changes/{cid}", headers=rig.engineer).json()
    assert [each["id"] for each in detail["verifications"]] == [str(second), first]
    assert detail["running"] is None
    old = client.get(f"{rig.base}/verifications/{first}", headers=rig.engineer).json()
    assert (old["latest"], old["allowed_actions"], old["version"]) == (False, [], 2)
    assert post(client, rig, f"/changes/{cid}/verifications", None, who="viewer").status_code == 403


def test_test_points_follow_the_sites_until_the_verdict_is_in(
    client: TestClient, rig: Rig, database: Database
) -> None:
    change = register(client, rig, summary="For a visit")
    path = f"{rig.base}/changes/{change['id']}/test-points"
    found = client.get(path, headers=rig.engineer)
    assert found.status_code == 200, found.text
    body = found.json()
    assert (body["change_id"], len(body["data"]), body["not_enough"]) == (change["id"], 4, None)
    assert body["data"][0]["name"] == "Point 1"
    again = client.get(path, headers=rig.engineer).json()
    assert [each["id"] for each in again["data"]] == [each["id"] for each in body["data"]]
    narrowed = client.get(f"{path}?cells={rig.scene.cells[0]}", headers=rig.engineer).json()
    assert len(narrowed["data"]) == 2
    bare = register(client, rig, summary="No place", cell_ids=rig.scene.cells[3:5])
    nothing = client.get(f"{rig.base}/changes/{bare['id']}/test-points", headers=rig.engineer).json()
    assert nothing["data"] == []
    assert nothing["not_enough"]["cells_without_place"] == 2
    assert client.get(f"{path}?cells=x", headers=rig.engineer).status_code == 422
    verify(database, rig, change["id"])
    assert client.get(path, headers=rig.engineer).status_code == 404


def test_every_change_route_refuses_a_role_without_it_and_hides_another_workspaces_change(
    client: TestClient, rig: Rig, database: Database
) -> None:
    change = register(client, rig, summary="Private")
    made = str(verify(database, rig, change["id"]))
    reads = (
        "/changes",
        f"/changes/{change['id']}",
        f"/verifications/{made}",
        f"/changes/{change['id']}/test-points",
    )
    for path in reads:
        assert client.get(f"{rig.base}{path}", headers=rig.care).status_code == 403, path
        outsider = client.get(f"{rig.base}{path}", headers=rig.outsider)
        assert (outsider.status_code, outsider.json()["type"]) == (404, "/problems/not-found"), path
    for path in ("/changes", f"/changes/{change['id']}/verifications"):
        assert post(client, rig, path, form(rig), who="outsider").status_code == 404
    assert accept(client, rig, made, '"1"', "outsider").status_code == 404
    absent = client.get(f"{rig.base}/changes/{uuid7()}", headers=rig.engineer)
    assert absent.status_code == 404
    assert client.get(f"{rig.base}/verifications/{uuid7()}", headers=rig.engineer).status_code == 404
    assert post(client, rig, f"/changes/{uuid7()}/verifications", None).status_code == 404


# Tests of the change routes: register, list, verdict job, acceptance, run again, test points and isolation.

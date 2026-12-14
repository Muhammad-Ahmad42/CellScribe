from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.intake.upload.limits import UploadLimits
from cellscribe.tests.fake_clamd import built_test_virus
from cellscribe.tests.integration.gate_tools import attachments, events_of, holds, jobs_named, outcome
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import Edge, hook_app, rows
from cellscribe.tests.integration.intake_flow_tools import (
    BIDI,
    SENDER,
    headers_workspace,
    mail_with,
    quarantine,
    queue,
    run_worker,
    send,
    start,
)
from cellscribe.tests.integration.quarantine_tools import KEY, with_key
from cellscribe.tests.integration.upload_tools import CSV
from cellscribe.tests.integration.upload_tools import post as upload

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("intake-flows")


@pytest.fixture(scope="module")
def edge() -> Edge:
    return Edge()


@pytest.fixture(scope="module")
def client(database: Database, root: Path, edge: Edge) -> Iterator[TestClient]:
    app = hook_app(database, KEY, root, edge)
    app.state.upload_limits = UploadLimits(member_limit=1000, workspace_limit=1000)
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def test_e1_a_signed_message_from_an_allowed_sender_passes_the_gate_and_queues_the_agent(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    flow = start(client, edge, database, allowed=True)
    message = send(client, database, flow, mail_with([("kpi.csv", CSV)]))
    listed = [job for job in queue(client, flow) if job["label"] == "Check an email"]
    assert [(job["state"], job["target"]) for job in listed] == [
        ("waiting", {"kind": "email", "id": str(message)})
    ]
    assert run_worker(database, root, flow.workspace)
    with database.admin() as admin:
        gate, subject, _, _, gated = outcome(admin, message)
        files = attachments(admin, message)
        agents = jobs_named(admin, flow.workspace, "agent")
        done = admin.execute(
            "SELECT done_at IS NOT NULL FROM core.job WHERE kind = 'gate' AND workspace_id = %s",
            (flow.workspace,),
        ).fetchone()
    assert (gate, subject, gated) == ("pass", "Week 46 KPIs", True)
    assert [(f[0], f[1], f[3], f[4], f[6]) for f in files] == [
        ("kpi.csv", "text/csv", "clean", "allowed", True)
    ]
    assert agents == [{"message_id": str(message)}]
    assert done == (True,)


def test_e2_an_unknown_sender_with_a_virus_is_held_for_both_reasons_and_cannot_be_released(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    flow = start(client, edge, database)
    raw = mail_with(
        [("a.csv", built_test_virus())], subject="Cells" + BIDI + "x", body="Line" + BIDI + "<b>y</b>"
    )
    message = send(client, database, flow, raw)
    assert run_worker(database, root, flow.workspace)
    with database.admin() as admin:
        assert holds(admin, message) == [["sender_not_allowed", "infected"]]
        assert len(jobs_named(admin, flow.workspace, "notify")) == 1
        assert events_of(admin, flow.workspace, message) >= 1
        assert jobs_named(admin, flow.workspace, "agent") == []
    listed = client.get(quarantine(flow), headers=flow.admin).json()
    assert [item["id"] for item in listed["data"]] == [str(message)]
    assert listed["data"][0]["reasons"] == ["sender_not_allowed", "infected"]
    url = f"{quarantine(flow)}/{message}"
    shown = client.get(url, headers=flow.admin).json()
    assert BIDI not in str(shown)
    assert "[U+202E]" in shown["subject"]
    assert "[U+202E]" in shown["body_text"]
    assert [(a["verdict"], a["threat_name"] is not None) for a in shown["attachments"]] == [
        ("infected", True)
    ]
    release = client.post(f"{url}/release", headers=with_key(flow.admin))
    assert (release.status_code, release.json()["type"]) == (409, "/problems/quarantine-infected")
    raw_key = str(rows(database, flow.mailbox)[0][5])
    assert LocalStorage(root).path_for(StorageKey(raw_key)).exists()
    assert client.delete(url, headers=with_key(flow.admin)).status_code == 204
    assert not LocalStorage(root).path_for(StorageKey(raw_key)).exists()
    with database.admin() as admin:
        kept = admin.execute(
            "SELECT (SELECT count(*) FROM intake.mail_message WHERE id = %(m)s), "
            "(SELECT count(*) FROM intake.attachment WHERE message_id = %(m)s AND object_key IS NULL), "
            "(SELECT count(*) FROM intake.hold WHERE message_id = %(m)s AND deleted_at IS NOT NULL)",
            {"m": message},
        ).fetchone()
    assert kept == (1, 1, 1)


def test_e2_allowing_an_authenticated_sender_then_releasing_queues_the_agent_once(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    flow = start(client, edge, database)
    message = send(client, database, flow, mail_with([("kpi.csv", CSV)]))
    assert run_worker(database, root, flow.workspace)
    with database.admin() as admin:
        assert holds(admin, message) == [["sender_not_allowed"]]
    url = f"{quarantine(flow)}/{message}"
    added = client.post(f"{url}/allow-sender", headers=with_key(flow.admin))
    assert (added.status_code, added.json()["pattern"]) == (201, SENDER)
    with database.admin() as admin:
        entries = admin.execute(
            "SELECT pattern, kind FROM intake.sender_allowlist WHERE workspace_id = %s", (flow.workspace,)
        ).fetchall()
    assert [tuple(entry) for entry in entries] == [(SENDER, "address")]
    first = client.post(f"{url}/release", headers=with_key(flow.admin))
    second = client.post(f"{url}/release", headers=with_key(flow.admin))
    assert (first.status_code, second.status_code) == (202, 409)
    with database.admin() as admin:
        assert jobs_named(admin, flow.workspace, "agent") == [{"message_id": str(message)}]


def test_e3_an_uploaded_csv_is_scanned_handed_to_the_load_job_and_a_repeat_is_refused(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, flow_headers = headers_workspace(database)
    data = CSV + f"{uuid7()}\n".encode()
    first = upload(client, workspace, flow_headers, data)
    assert first.status_code == 202
    file_id = first.json()["file"]["id"]
    assert run_worker(database, root, workspace)
    url = f"/v1/workspaces/{workspace}/files/{file_id}"
    shown = client.get(url, headers=flow_headers)
    assert shown.status_code == 200
    assert shown.json()["state"] == "checking"
    with database.admin() as admin:
        loads = jobs_named(admin, workspace, "load")
        done = admin.execute(
            "SELECT done_at IS NOT NULL FROM core.job WHERE kind = 'ingest' AND workspace_id = %s",
            (workspace,),
        ).fetchone()
    assert loads == [{"file_id": file_id}]
    assert done == (True,)
    again = upload(client, workspace, flow_headers, data, {"name": "Copy.csv"})
    assert (again.status_code, again.json()["type"]) == (409, "/problems/duplicate-file")
    assert again.json()["existing"]["file_id"] == file_id


def test_e4_with_the_scanner_down_the_gate_defers_then_holds_after_a_day(
    client: TestClient, edge: Edge, database: Database, root: Path
) -> None:
    flow = start(client, edge, database, allowed=True)
    message = send(client, database, flow, mail_with([("kpi.csv", CSV)]))
    assert run_worker(database, root, flow.workspace, "close")
    with database.admin() as admin:
        assert outcome(admin, message)[0] is None
        assert holds(admin, message) == []
        pending = admin.execute(
            "SELECT done_at IS NULL, run_after > now() FROM core.job "
            "WHERE kind = 'gate' AND workspace_id = %s",
            (flow.workspace,),
        ).fetchone()
    assert pending == (True, True)
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.mail_message SET received_at = now() - interval '25 hours' WHERE id = %s",
            (message,),
        )
        admin.execute(
            "UPDATE core.job SET run_after = now() WHERE workspace_id = %s AND kind = 'gate'",
            (flow.workspace,),
        )
    assert run_worker(database, root, flow.workspace, "close")
    with database.admin() as admin:
        assert holds(admin, message) == [["scan_unavailable"]]
        assert [(f[3], f[4], f[6]) for f in attachments(admin, message)] == [
            ("not_scanned", "not_checked", False)
        ]
        assert jobs_named(admin, flow.workspace, "agent") == []


# End-to-end database tests for batch 5.1: hook to gate to quarantine to release, and upload to ingest.

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.delivery_tools import drain, services, with_storage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.packs_tools import (
    NO_HASH,
    OUTSIDE,
    Rig,
    build_pack,
    decide,
    make_rig,
    read,
    smtp_sender,
    submit,
    v1_tier,
)
from cellscribe.tests.integration.sources_tools import KEY

pytestmark = pytest.mark.integration
tier = pytest.fixture(scope="module")(v1_tier)
AUDITED = "SELECT action FROM audit.event WHERE workspace_id = %s"
OUTBOUND = "SELECT state, address FROM delivery.outbound WHERE workspace_id = %s AND template <> 'M8'"


@pytest.fixture(scope="module")
def world(
    database: Database, tmp_path_factory: pytest.TempPathFactory, tier: None
) -> Iterator[tuple[Rig, TestClient]]:
    rig = make_rig(database, tmp_path_factory.mktemp("outside"))
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, rig.root)
        yield rig, client


def test_a_pack_waits_for_approval_and_a_stale_hash_or_a_second_request_is_refused(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    sender = FakeSender()
    pack = build_pack(database, rig, sender)
    digest = read(client, rig, pack)["content_hash"]
    assert submit(client, rig, pack, NO_HASH).status_code == 412
    sent = submit(client, rig, pack, digest)
    assert sent.status_code == 201
    assert sent.json()["status"] == "pending"
    assert submit(client, rig, pack, digest).status_code == 409
    drain(database, services(rig.root, sender))
    assert sender.sent == []
    assert one(database, OUTBOUND, (rig.workspace,)) == []
    waiting = read(client, rig, pack)
    assert waiting["state"] == "waiting"
    assert waiting["cover_note"]["withheld_actions"][0]["code"] == "waiting_for_approval"


def test_the_outgoing_read_shows_the_message_and_is_closed_to_those_who_cannot_approve(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    digest = read(client, rig, pack)["content_hash"]
    approval = submit(client, rig, pack, digest).json()["id"]
    path = f"{rig.base}/approvals/{approval}/outgoing"
    shown = client.get(path, headers=rig.manager).json()
    assert shown["subject_type"] == "compliance_pack"
    assert shown["to"][0]["external"] is True
    assert shown["content_hash"] == digest
    assert {each["media_type"] for each in shown["attachments"]} >= {"application/pdf"}
    assert client.get(path, headers=rig.engineer).status_code == 403


def test_an_approved_pack_goes_to_the_outside_address_through_the_fake_smtp(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    with fake_smtp() as server:
        sender = smtp_sender(server.server_address[1])
        pack = build_pack(database, rig, sender)
        digest = read(client, rig, pack)["content_hash"]
        approval = submit(client, rig, pack, digest).json()["id"]
        drain(database, services(rig.root, sender))
        assert server.messages == []
        body = {"decision": "approved", "content_hash": digest}
        assert decide(client, rig, approval, body).status_code == 200
        drain(database, services(rig.root, sender))
    assert len(server.messages) == 1
    message = server.messages[0]
    assert f"To: {OUTSIDE}" in message
    assert "application/pdf" in message
    assert "spreadsheetml" in message
    assert read(client, rig, pack)["state"] == "sent"
    audited = {row[0] for row in one(database, AUDITED, (rig.workspace,))}
    assert {"compliance_pack.sent_for_approval", "compliance_pack.approved", "outbound.sent"} <= audited


def test_a_rejected_pack_sends_nothing_and_opens_for_editing(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    sender = FakeSender()
    pack = build_pack(database, rig, sender)
    digest = read(client, rig, pack)["content_hash"]
    approval = submit(client, rig, pack, digest).json()["id"]
    body = {"decision": "rejected", "content_hash": digest, "reason_code": "figure_wrong"}
    assert decide(client, rig, approval, body).status_code == 200
    drain(database, services(rig.root, sender))
    shown = read(client, rig, pack)
    assert shown["state"] == "rejected"
    assert shown["cover_note"]["allowed_actions"] == ["edit"]
    assert sender.sent == []
    rows = one(database, "SELECT 1 FROM delivery.outbound WHERE report_id = %s", (pack,))
    assert rows == []


def test_another_workspace_cannot_decide_or_read_the_outgoing_of_an_approval(
    database: Database, world: tuple[Rig, TestClient]
) -> None:
    rig, client = world
    pack = build_pack(database, rig, FakeSender())
    digest = read(client, rig, pack)["content_hash"]
    approval = submit(client, rig, pack, digest).json()["id"]
    other = make_rig(database, rig.root)
    assert client.get(f"{other.base}/approvals/{approval}/outgoing", headers=other.manager).status_code == 404
    body = {"decision": "approved", "content_hash": digest}
    assert decide(client, other, approval, body).status_code == 404


# Outside sends: nothing leaves before an approval, then the pack reaches the outside address once.

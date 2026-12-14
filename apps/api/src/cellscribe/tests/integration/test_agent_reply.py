from collections.abc import Iterator

import pytest

from cellscribe.modules.analysis import service as analysis
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.agent_reply_tools import (
    Scene,
    decide,
    draft_reply,
    new_scene,
    row,
    run_jobs,
)
from cellscribe.tests.integration.agent_tools import worst
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env, make_env

pytestmark = pytest.mark.integration
PENDING = (
    "SELECT a.id, a.content_hash, p.id FROM workflow.approval a "
    "JOIN agent.reply p ON p.id = a.subject_id WHERE p.message_id = %s"
)


async def _ranked(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
    return [worst()]


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "rank_worst_cells", _ranked)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent-reply"))


def pending(database: Database, scene: Scene) -> tuple[str, str, str]:
    found = row(database, PENDING, (scene.message,))
    return str(found[0]), str(found[1]), str(found[2])


def test_an_approved_reply_is_sent_in_the_original_thread(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        services = draft_reply(database, scene, server)
        approval, content_hash, reply = pending(database, scene)
        answer = decide(env.client, scene, approval, {"decision": "approved", "content_hash": content_hash})
        assert answer.status_code == 200, answer.text
        run_jobs(database, services)
        assert len(server.messages) == 1
        sent = server.messages[0]
    assert f"In-Reply-To: <{scene.message}@x>" in sent
    assert f"References: <{scene.message}@x>" in sent
    assert "3.45" in sent
    state = row(database, "SELECT state, sent_at IS NOT NULL FROM agent.reply WHERE id = %s", (reply,))
    assert state == ("sent", True)
    run = row(
        database,
        "SELECT state, finished_at IS NOT NULL FROM agent.agent_run WHERE message_id = %s",
        (scene.message,),
    )
    assert run == ("done", True)
    audited = row(
        database,
        "SELECT count(*) FROM audit.event WHERE action = 'reply.sent' AND target = %s",
        (f"agent.reply:{reply}",),
    )
    assert audited == (1,)
    events = row(
        database,
        "SELECT count(*) FROM core.event_outbox WHERE type = 'reply.sent' AND workspace_id = %s",
        (scene.workspace,),
    )
    assert events[0] == 1


def test_a_rejected_reply_is_withdrawn_and_nothing_is_sent(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        services = draft_reply(database, scene, server)
        approval, content_hash, reply = pending(database, scene)
        body = {"decision": "rejected", "content_hash": content_hash, "reason_code": "needs_person"}
        assert decide(env.client, scene, approval, body).status_code == 200
        run_jobs(database, services)
        assert server.messages == []
    assert row(database, "SELECT state FROM agent.reply WHERE id = %s", (reply,)) == ("withdrawn",)
    run = row(
        database, "SELECT state, outcome_code FROM agent.agent_run WHERE message_id = %s", (scene.message,)
    )
    assert run == ("closed", "reply_rejected")


def test_the_new_routes_answer(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        draft_reply(database, scene, server)
    _, content_hash, reply = pending(database, scene)
    client, base, head = env.client, scene.base, scene.manager
    assert client.get(f"{base}/emails/summary", headers=head, params={"day": "2026-11-17"}).status_code == 200
    page = client.get(f"{base}/emails", headers=head).json()
    assert [each["state"] for each in page["data"]] == ["waiting"]
    email = client.get(f"{base}/emails/{scene.message}", headers=head)
    assert email.status_code == 200
    assert email.json()["body"]["format"] == "text"
    run = client.get(f"{base}/agent-runs/{email.json()['run_id']}", headers=head)
    assert run.status_code == 200
    assert run.json()["draft"]["reply_id"] == reply
    got = client.get(f"{base}/replies/{reply}", headers=head)
    assert got.status_code == 200
    assert got.headers["etag"] == '"1"'
    assert "edit" in got.json()["allowed_actions"]
    edited = client.patch(
        f"{base}/replies/{reply}", headers={**head, "If-Match": '"1"'}, json={"body": "A new text."}
    )
    assert edited.status_code == 200
    assert edited.headers["etag"] == '"2"'
    stale = client.patch(
        f"{base}/replies/{reply}", headers={**head, "If-Match": '"1"'}, json={"body": "Again."}
    )
    assert stale.status_code == 412
    listed = client.get(f"{base}/replies", headers=head, params={"state": "sent"})
    assert listed.json()["data"] == []
    csv = client.get(f"{base}/replies/export", headers=head)
    assert csv.status_code == 200
    assert csv.text.startswith("Subject,Kind,To")
    assert (
        content_hash
        != row(database, "SELECT content_hash FROM workflow.approval WHERE subject_id = %s", (reply,))[0]
    )
    settings = client.get(f"{base}/agent-settings", headers=scene.admin)
    assert settings.json()["inside_domains"] == ["operator.example"]


# The reply flow: an approved reply is sent in its thread, a rejected one is withdrawn, the new routes answer.

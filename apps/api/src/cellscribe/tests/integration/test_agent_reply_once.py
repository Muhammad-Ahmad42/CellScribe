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
DUE = "UPDATE core.job SET run_after = now() WHERE kind = 'reply_send' AND workspace_id = %s"
MARK = (
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (%s, %s, 'reply.send_started', %s, '{}'::jsonb)"
)
COUNT = "SELECT count(*) FROM audit.event WHERE action = %s AND target = %s"


async def _ranked(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
    return [worst()]


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "rank_worst_cells", _ranked)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent-reply-once"))


def approve(env: Env, database: Database, scene: Scene) -> str:
    found = row(database, PENDING, (scene.message,))
    body = {"decision": "approved", "content_hash": str(found[1])}
    assert decide(env.client, scene, str(found[0]), body).status_code == 200
    return str(found[2])


def test_a_temporary_failure_gives_the_reply_back_and_the_retry_sends_it_once(
    env: Env, database: Database
) -> None:
    scene = new_scene(database)
    with fake_smtp(refuse="450 busy") as server:
        services = draft_reply(database, scene, server)
        reply = approve(env, database, scene)
        run_jobs(database, services)
        assert server.messages == []
        target = f"agent.reply:{reply}"
        assert row(database, COUNT, ("reply.send_returned", target)) == (1,)
        assert row(database, "SELECT state FROM agent.reply WHERE id = %s", (reply,)) == ("sending",)
        server.refuse = ""
        with database.admin() as admin:
            admin.execute(DUE, (scene.workspace,))
        run_jobs(database, services)
        assert len(server.messages) == 1
    assert row(database, "SELECT state FROM agent.reply WHERE id = %s", (reply,)) == ("sent",)
    assert row(database, COUNT, ("reply.sent", target)) == (1,)


def test_a_reply_found_already_sending_is_never_sent_again_and_ends_interrupted(
    env: Env, database: Database
) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        services = draft_reply(database, scene, server)
        reply = approve(env, database, scene)
        run_jobs(database, services, 1)
        target = f"agent.reply:{reply}"
        run = row(database, "SELECT id FROM agent.agent_run WHERE message_id = %s", (scene.message,))
        with database.admin() as admin:
            admin.execute(MARK, (scene.workspace, f"agent:{run[0]}", target))
        run_jobs(database, services)
        assert server.messages == []
    assert row(database, "SELECT state FROM agent.reply WHERE id = %s", (reply,)) == ("failed",)
    assert row(database, COUNT, ("reply.send_failed", target)) == (1,)
    detail = row(
        database,
        "SELECT detail->>'code' FROM audit.event WHERE action = 'reply.send_failed' AND target = %s",
        (target,),
    )
    assert detail == ("interrupted",)


# At most once for the reply send: a temporary failure gives the claim back, a leftover one ends it.

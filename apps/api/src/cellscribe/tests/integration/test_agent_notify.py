import json
from collections.abc import Iterator
from typing import cast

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
from cellscribe.tests.integration.test_agent_question import LOW, start

pytestmark = pytest.mark.integration
NOTIFY = "SELECT payload FROM core.job WHERE kind = 'notify' AND workspace_id = %s ORDER BY id"
DUE = "UPDATE core.job SET run_after = now() WHERE workspace_id = %s AND kind = %s"
PENDING = (
    "SELECT a.id, a.content_hash FROM workflow.approval a "
    "JOIN agent.reply p ON p.id = a.subject_id WHERE p.message_id = %s"
)
STATE = "SELECT state, outcome_code FROM agent.agent_run WHERE message_id = %s"
REPLY = "SELECT state FROM agent.reply WHERE message_id = %s"


async def _ranked(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
    return [worst()]


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "rank_worst_cells", _ranked)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent-notify"))


def payloads(database: Database, scene: Scene) -> list[dict[str, object]]:
    with database.admin() as admin:
        found = admin.execute(NOTIFY, (scene.workspace,)).fetchall()
    return [
        cast(dict[str, object], json.loads(each[0]) if isinstance(each[0], str) else each[0])
        for each in found
    ]


def test_a_hand_over_by_the_type_rule_queues_one_notice(database: Database) -> None:
    scene = new_scene(database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE agent.setting SET inside_domains = ARRAY['other.example'] WHERE workspace_id = %s",
            (scene.workspace,),
        )
    with fake_smtp() as server:
        start(database, scene, server, LOW)
    assert payloads(database, scene) == [
        {"event": "hand_over", "email_id": str(scene.message), "email_type": "analysis_request"}
    ]


def test_an_unanswered_question_hands_over_when_it_expires(database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        services = start(database, scene, server, LOW)
        with database.admin() as admin:
            admin.execute(DUE, (scene.workspace, "clarification_expiry"))
        run_jobs(database, services)
    state = row(
        database, "SELECT state, outcome_code FROM agent.agent_run WHERE message_id = %s", (scene.message,)
    )
    assert state == ("closed", "no_answer")
    assert [each["event"] for each in payloads(database, scene)] == ["hand_over"]


def test_a_reply_that_finally_fails_to_send_queues_one_failure_notice(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp(refuse="450 busy") as server:
        services = draft_reply(database, scene, server)
        found = row(database, PENDING, (scene.message,))
        body = {"decision": "approved", "content_hash": str(found[1])}
        assert decide(env.client, scene, str(found[0]), body).status_code == 200
        for _ in range(8):
            run_jobs(database, services)
            with database.admin() as admin:
                admin.execute(DUE, (scene.workspace, "reply_send"))
    assert row(database, REPLY, (scene.message,)) == ("failed",)
    failures = [each for each in payloads(database, scene) if each["event"] == "reply_send_failed"]
    assert len(failures) == 1
    assert failures[0]["email_type"] == "analysis_request"
    assert int(str(failures[0]["attempts"])) >= 1
    assert failures[0]["approver_id"] is None


# Integration tests for the agent's notify jobs: a hand-over, an expired question, a reply that fails.

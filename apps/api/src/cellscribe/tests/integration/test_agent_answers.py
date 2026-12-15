import json
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.agent_reply_tools import Scene, new_scene, row, run_jobs
from cellscribe.tests.integration.agent_tools import ENQUEUE, ScriptedRuntime, replies
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.test_agent_question import LOW, start

pytestmark = pytest.mark.integration
DUE = "UPDATE core.job SET run_after = now() WHERE workspace_id = %s AND kind = 'clarification_expiry'"
PARENT = "SELECT state, outcome_code, finished_at IS NOT NULL FROM agent.agent_run WHERE message_id = %s"
CHILD = "SELECT count(*) FROM agent.agent_run WHERE parent_run_id IS NOT NULL AND thread_id = %s"
QUESTION = "SELECT question_message_id FROM agent.agent_run WHERE message_id = %s"
EVENTS = "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = %s"
SURE = '{"email_type": "management_request", "confidence_pct": 95}'
SENDER = "ops@operator.example"


def add_answer(database: Database, scene: Scene, refs: str, sender: str = SENDER, **more: str) -> UUID:
    message = uuid7()
    gate = more.get("gate", "pass")
    auth = json.dumps(
        {"results": more.get("results", "ok"), "envelope_from": more.get("envelope", sender), "key_id": "k1"}
    )
    headers = json.dumps({"references": refs, **{k: v for k, v in more.items() if k.startswith("auto")}})
    with database.admin() as admin:
        mailbox = admin.execute(
            "SELECT mailbox_id FROM intake.mail_thread WHERE id = %s", (scene.thread,)
        ).fetchone()
        assert mailbox is not None
        admin.execute(
            "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
            "from_addr, received_at, auth, headers, raw_key, gate, gated_at) VALUES (%s, %s, %s, %s, %s, %s, "
            "now(), CAST(%s AS jsonb), CAST(%s AS jsonb), 'k', %s, now())",
            (
                message,
                scene.workspace,
                scene.thread,
                mailbox[0],
                f"<{message}@x>",
                sender,
                auth,
                headers,
                gate,
            ),
        )
    return message


def deliver(database: Database, scene: Scene, services: dict[str, object], message: UUID) -> None:
    services[MODEL_SERVICE] = ScriptedRuntime(ScriptedGateway(replies(SURE), "m"))
    payload = json.dumps({"message_id": str(message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{message}"}, As(workspace=scene.workspace))
    assert AGENT_SERVICE in services
    run_jobs(database, services)


def asked(database: Database, scene: Scene) -> tuple[dict[str, object], str]:
    with fake_smtp() as server:
        services = start(database, scene, server, LOW)
    return services, str(row(database, QUESTION, (scene.message,))[0])


def test_an_answer_starts_a_child_run_and_the_expiry_then_does_nothing(database: Database) -> None:
    scene = new_scene(database)
    services, question = asked(database, scene)
    assert question.startswith("<")
    answer = add_answer(database, scene, f"<{scene.message}@x> {question}")
    deliver(database, scene, services, answer)
    assert row(database, PARENT, (scene.message,)) == ("closed", "answered", True)
    child = row(database, "SELECT parent_run_id, state FROM agent.agent_run WHERE message_id = %s", (answer,))
    parent = row(database, "SELECT id FROM agent.agent_run WHERE message_id = %s", (scene.message,))
    assert child[0] == parent[0]
    assert row(database, EVENTS, (scene.workspace, "agent_run.answer_received")) == (1,)
    with database.admin() as admin:
        admin.execute(DUE, (scene.workspace,))
    run_jobs(database, services)
    assert row(database, PARENT, (scene.message,)) == ("closed", "answered", True)
    assert row(database, EVENTS, (scene.workspace, "agent_run.clarification_expired")) == (0,)


def test_an_answer_from_another_address_starts_nothing_and_the_expiry_hands_over(database: Database) -> None:
    scene = new_scene(database)
    services, question = asked(database, scene)
    other = add_answer(database, scene, question, sender="someone@operator.example")
    deliver(database, scene, services, other)
    assert row(database, PARENT, (scene.message,)) == ("clarifying", None, False)
    assert row(database, CHILD, (scene.thread,)) == (0,)
    with database.admin() as admin:
        admin.execute(DUE, (scene.workspace,))
    run_jobs(database, services)
    assert row(database, PARENT, (scene.message,)) == ("closed", "no_answer", True)


def test_an_unauthenticated_answer_starts_nothing(database: Database) -> None:
    scene = new_scene(database)
    services, question = asked(database, scene)
    forged = add_answer(database, scene, question, gate="quarantine", results="spf=fail")
    deliver(database, scene, services, forged)
    assert row(database, PARENT, (scene.message,)) == ("clarifying", None, False)
    assert row(database, CHILD, (scene.thread,)) == (0,)


def test_an_automatic_answer_starts_nothing(database: Database) -> None:
    scene = new_scene(database)
    services, question = asked(database, scene)
    automatic = add_answer(database, scene, question, **{"auto-submitted": "auto-replied"})
    deliver(database, scene, services, automatic)
    assert row(database, PARENT, (scene.message,)) == ("clarifying", None, False)
    assert row(database, CHILD, (scene.thread,)) == (0,)


def test_an_answer_after_the_expiry_is_a_new_normal_run(database: Database) -> None:
    scene = new_scene(database)
    services, question = asked(database, scene)
    with database.admin() as admin:
        admin.execute(DUE, (scene.workspace,))
    run_jobs(database, services)
    assert row(database, PARENT, (scene.message,)) == ("closed", "no_answer", True)
    late = add_answer(database, scene, question)
    deliver(database, scene, services, late)
    found = row(database, "SELECT parent_run_id IS NULL FROM agent.agent_run WHERE message_id = %s", (late,))
    assert found == (True,)
    assert row(database, PARENT, (scene.message,)) == ("closed", "no_answer", True)


# Integration tests for M7 answers: a matching answer starts a child run, anything else leaves the expiry.

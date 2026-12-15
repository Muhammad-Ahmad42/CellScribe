import json

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.agent_reply_tools import new_scene, row, run_jobs
from cellscribe.tests.integration.agent_tools import ENQUEUE, ScriptedRuntime, replies
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.test_agent_answers import QUESTION, add_answer
from cellscribe.tests.integration.test_agent_question import TWO, start

pytestmark = pytest.mark.integration
PICKED = '{"email_type": "management_request", "confidence_pct": 95}'
NOTHING = '{"email_type": "unknown", "confidence_pct": 0}'
CHILD = "SELECT email_type, state, outcome_code FROM agent.agent_run WHERE message_id = %s"


def answer_with(database: Database, reply: str) -> tuple[ScriptedGateway, tuple[object, ...]]:
    scene = new_scene(database)
    with fake_smtp() as server:
        services = start(database, scene, server, TWO)
    question = str(row(database, QUESTION, (scene.message,))[0])
    answer = add_answer(database, scene, f"<{scene.message}@x> {question}")
    gateway = ScriptedGateway(replies(reply), "m")
    services[MODEL_SERVICE] = ScriptedRuntime(gateway)
    payload = json.dumps({"message_id": str(answer)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{answer}"}, As(workspace=scene.workspace))
    assert AGENT_SERVICE in services
    run_jobs(database, services, 1)
    return gateway, row(database, CHILD, (answer,))


def test_an_answer_that_picks_an_offered_type_is_classified_as_that_type(database: Database) -> None:
    gateway, child = answer_with(database, PICKED)
    prompt = gateway.requests[0].prompt
    assert "kpi_report, management_request" in prompt
    assert "Earlier email:" in prompt
    assert child[0] == "management_request"
    assert child[2] != "unknown_type"


def test_an_answer_that_says_nothing_useful_still_hands_over(database: Database) -> None:
    _, child = answer_with(database, NOTHING)
    assert child == ("unknown", "closed", "unknown_type")


# Tests for M7 answers: the child run classifies with the earlier email and the offered types.

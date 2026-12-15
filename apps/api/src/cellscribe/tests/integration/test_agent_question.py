import json
from email import message_from_string, policy

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.mailer import MAIL_SETTINGS_SERVICE
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.agent.ports_real import build_ports
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.tests.fake_smtp import Server, fake_smtp
from cellscribe.tests.integration.agent_reply_tools import (
    Scene,
    mail_settings,
    new_scene,
    row,
    run_jobs,
)
from cellscribe.tests.integration.agent_tools import ENQUEUE, ScriptedRuntime, replies
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
LOW = '{"email_type": "analysis_request", "confidence_pct": 41}'
TWO = (
    '{"email_type": "kpi_report", "confidence_pct": 48, '
    '"second_type": "management_request", "second_confidence_pct": 40}'
)
RUN = "SELECT state, outcome_code, asked_at IS NOT NULL FROM agent.agent_run WHERE message_id = %s"


def plain(raw: str) -> str:
    found = message_from_string(raw, policy=policy.default).get_body(preferencelist=("plain",))
    return str(found.get_content()) if found is not None else ""


def start(database: Database, scene: Scene, server: Server, answer: str) -> dict[str, object]:
    gateway = ScriptedGateway(replies(answer), "m")
    payload = json.dumps({"message_id": str(scene.message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{scene.message}"}, As(workspace=scene.workspace))
    services: dict[str, object] = {
        AGENT_SERVICE: build_ports(),
        MODEL_SERVICE: ScriptedRuntime(gateway),
        MAIL_SETTINGS_SERVICE: mail_settings(server),
    }
    run_jobs(database, services)
    return services


def test_an_unsure_type_from_an_inside_sender_is_asked_once_in_fixed_words(database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        start(database, scene, server, LOW)
        assert len(server.messages) == 1
        sent = server.messages[0]
    assert "Auto-Submitted: auto-replied" in sent
    assert "\nReply-To" not in sent
    assert f"In-Reply-To: <{scene.message}@x>" in sent
    body = plain(sent)
    assert "Do you want CellScribe to check the cells you name" in body
    assert "\n-- \n" in body.replace("\r\n", "\n")
    assert "Times in " in body
    assert row(database, RUN, (scene.message,)) == ("clarifying", None, True)
    job = row(database, "SELECT count(*) FROM core.job WHERE kind = 'clarification_expiry'", ())
    assert int(str(job[0])) >= 1


def test_two_close_types_are_asked_in_one_question(database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        start(database, scene, server, TWO)
        sent = server.messages[0]
    assert "reply with the summary, or to pass your request for figures" in plain(sent)


def test_an_outside_sender_is_handed_over_and_never_asked(database: Database) -> None:
    scene = new_scene(database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE agent.setting SET inside_domains = ARRAY['other.example'] WHERE workspace_id = %s",
            (scene.workspace,),
        )
    with fake_smtp() as server:
        start(database, scene, server, LOW)
        assert server.messages == []
    assert row(database, RUN, (scene.message,)) == ("closed", "low_confidence", False)


# Integration tests for M7: one fixed question per thread to an inside sender, handed over otherwise.

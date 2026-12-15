import json
from collections.abc import Iterator
from datetime import date
from typing import cast
from uuid import UUID, uuid4

import pytest

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.mailer import MAIL_SETTINGS_SERVICE
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.agent.ports_real import build_ports
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.results.agent_tools import CellExplained, CellIssueFact
from cellscribe.tests.fake_smtp import Server, fake_smtp
from cellscribe.tests.integration.agent_reply_tools import (
    CLASSIFIED,
    GOOD,
    PLAN,
    Scene,
    decide,
    mail_settings,
    new_scene,
    row,
    run_jobs,
)
from cellscribe.tests.integration.agent_tools import ENQUEUE, ScriptedRuntime, replies, worst
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env, headers_for, make_env

pytestmark = pytest.mark.integration
COMPLAINT = '{"email_type": "complaint", "confidence_pct": 93}'
COMPLAINT_PLAN = '{"steps": [{"tool": "explain_cell", "cell_id": 7, "day": "2026-11-17"}]}'
COMPLAINT_GOOD = (
    '{"segments": [{"kind": "text", "text": "The cell LON-0042 shows a drop rate of "},'
    '{"kind": "figure", "fact_key": "cell.7.1.drop_rate.value"}, {"kind": "text", "text": "."}]}'
)
RESUME = "SELECT core.enqueue_job('agent_resume', CAST(:p AS jsonb), :d, NULL)"


async def _explained(session: object, day: object, cell_id: int) -> CellExplained:
    issue = CellIssueFact("i", "Drop rate", "%", "major", 3.45, 0.8, None)
    return CellExplained(7, "LON-0042", date(2026, 11, 17), [issue])


@pytest.fixture(autouse=True)
def tools(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(analysis, "explain_cell", _explained)


@pytest.fixture(scope="module")
def env(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Env]:
    yield from make_env(database, tmp_path_factory.mktemp("agent-complaints"))


def care_agents(database: Database, scene: Scene) -> tuple[dict[str, str], dict[str, str]]:
    first = headers_for(database, scene.workspace, "care_agent")
    second = headers_for(database, scene.workspace, "care_agent")
    with database.admin() as admin:
        users = admin.execute(
            "SELECT user_id FROM core.membership WHERE workspace_id = %s AND role = 'care_agent' "
            "ORDER BY user_id",
            (scene.workspace,),
        ).fetchall()
        for position, found in enumerate(users, start=1):
            admin.execute(
                "INSERT INTO workflow.complaint_rota (workspace_id, user_id, position) VALUES (%s, %s, %s)",
                (scene.workspace, found[0], position),
            )
        mine = admin.execute(
            "SELECT 1 FROM core.membership WHERE workspace_id = %s AND user_id = %s",
            (scene.workspace, users[0][0]),
        )
        assert mine.fetchone() is not None
    return first, second


def start(database: Database, scene: Scene, gateway: ScriptedGateway, server_port: int) -> dict[str, object]:
    payload = json.dumps({"message_id": str(scene.message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{scene.message}"}, As(workspace=scene.workspace))
    return {
        AGENT_SERVICE: build_ports(),
        MODEL_SERVICE: ScriptedRuntime(gateway),
        MAIL_SETTINGS_SERVICE: mail_settings_for(server_port),
    }


def mail_settings_for(port: int) -> object:
    class Holder:
        server_address = ("127.0.0.1", port)

    return mail_settings(cast(Server, Holder()))


def assigned_pair(env: Env, database: Database, scene: Scene) -> tuple[dict[str, str], dict[str, str], str]:
    first, second = care_agents(database, scene)
    listed = [env.client.get(f"{scene.base}/complaints", headers=each).json() for each in (first, second)]
    owner = first if listed[0]["total"] == 1 else second
    other = second if owner is first else first
    run = (listed[0] if owner is first else listed[1])["data"][0]["id"]
    return owner, other, str(run)


def test_a_complaint_is_assigned_approved_and_sent(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        first, second = care_agents(database, scene)
        gateway = ScriptedGateway(replies(COMPLAINT, COMPLAINT_PLAN, COMPLAINT_GOOD), "m")
        services = start(database, scene, gateway, int(server.server_address[1]))
        run_jobs(database, services, 1)
        pages = [env.client.get(f"{scene.base}/complaints", headers=each).json() for each in (first, second)]
        assert sorted(each["total"] for each in pages) == [0, 1]
        mine = first if pages[0]["total"] == 1 else second
        item = (pages[0] if mine is first else pages[1])["data"][0]
        assert (item["state"], item["allowed_actions"]) == ("needs_reply", ["reply", "send_for_approval"])
        detail = env.client.get(f"{scene.base}/complaints/{item['id']}", headers=mine).json()
        send = {**mine, "Idempotency-Key": str(uuid4())}
        sent = env.client.post(
            f"{scene.base}/complaints/{item['id']}/send-for-approval",
            headers=send,
            json={"content_hash": detail["draft"]["content_hash"]},
        )
        assert sent.status_code == 201, sent.text
        approval = row(
            database,
            "SELECT id FROM workflow.approval WHERE subject_type = 'complaint_reply' AND workspace_id = %s",
            (scene.workspace,),
        )
        body = {"decision": "approved", "content_hash": detail["draft"]["content_hash"]}
        assert decide(env.client, scene, str(approval[0]), body).status_code == 200
        run_jobs(database, services)
        assert len(server.messages) == 1
    run = row(database, "SELECT state FROM agent.agent_run WHERE id = %s", (UUID(item["id"]),))
    assert run == ("done",)


def test_a_care_agent_sees_only_assigned_complaints(env: Env, database: Database) -> None:
    scene = new_scene(database)
    with fake_smtp() as server:
        first, second = care_agents(database, scene)
        gateway = ScriptedGateway(replies(COMPLAINT, COMPLAINT_PLAN, COMPLAINT_GOOD), "m")
        run_jobs(database, start(database, scene, gateway, int(server.server_address[1])), 1)
    pages = {
        id(each): env.client.get(f"{scene.base}/complaints", headers=each).json() for each in (first, second)
    }
    owner = first if pages[id(first)]["total"] == 1 else second
    other = second if owner is first else first
    run = pages[id(owner)]["data"][0]["id"]
    assert pages[id(other)]["data"] == []
    assert env.client.get(f"{scene.base}/complaints/{run}", headers=owner).status_code == 200
    assert env.client.get(f"{scene.base}/complaints/{run}", headers=other).status_code == 404
    everyone = env.client.get(f"{scene.base}/complaints", headers=scene.manager).json()
    assert (everyone["scope"], everyone["total"]) == ("all", 1)


def test_an_automatic_message_is_closed_by_the_loop_guard(database: Database) -> None:
    scene = new_scene(database)
    with database.admin() as admin:
        admin.execute(
            'UPDATE intake.mail_message SET headers = \'{"auto-submitted": "auto-replied"}\' WHERE id = %s',
            (scene.message,),
        )
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN, GOOD), "m")
    payload = json.dumps({"message_id": str(scene.message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{scene.message}"}, As(workspace=scene.workspace))
    services: dict[str, object] = {AGENT_SERVICE: build_ports(), MODEL_SERVICE: ScriptedRuntime(gateway)}
    run_jobs(database, services, 1)
    found = row(
        database, "SELECT state, outcome_code FROM agent.agent_run WHERE message_id = %s", (scene.message,)
    )
    assert found == ("closed", "loop_guard")
    assert gateway.requests == []


def test_agent_resume_continues_a_waiting_run(database: Database, monkeypatch: pytest.MonkeyPatch) -> None:
    scene = new_scene(database)
    calls: list[int] = []

    async def _ranked(session: object, day: object, limit: int) -> list[analysis.WorstCell]:
        calls.append(1)
        if len(calls) == 1:
            raise RuntimeError("tool unavailable")
        return [worst()]

    monkeypatch.setattr(analysis, "rank_worst_cells", _ranked)
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN, GOOD), "m")
    payload = json.dumps({"message_id": str(scene.message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{scene.message}"}, As(workspace=scene.workspace))
    services: dict[str, object] = {AGENT_SERVICE: build_ports(), MODEL_SERVICE: ScriptedRuntime(gateway)}
    run_jobs(database, services, 1)
    found = row(database, "SELECT id FROM agent.agent_run WHERE message_id = %s", (scene.message,))
    with database.admin() as admin:
        admin.execute(
            "UPDATE agent.agent_run SET state = 'waiting', waiting_on = 'jobs' WHERE id = %s", (found[0],)
        )
    resume = {"p": json.dumps({"run_id": str(found[0]), "wait": "jobs"}), "d": "resume:1"}
    scalar(database, RESUME, resume, As(workspace=scene.workspace))
    run_jobs(database, services, 1)
    after = row(database, "SELECT state, waiting_on FROM agent.agent_run WHERE id = %s", (found[0],))
    assert after == ("waiting", "approval")
    assert row(database, "SELECT count(*) FROM agent.draft WHERE run_id = %s", (found[0],)) == (1,)


# The complaint flow, the care agent's reach, the loop guard at the start and a resume from the checkpoint.

from dataclasses import dataclass
from uuid import UUID, uuid4

import httpx2

from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.tests.fake_smtp import fake_smtp
from cellscribe.tests.integration.agent_reply_tools import Scene, new_scene, row, run_jobs
from cellscribe.tests.integration.agent_tools import replies
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.quarantine_tools import Env
from cellscribe.tests.integration.test_agent_complaints import (
    COMPLAINT,
    COMPLAINT_GOOD,
    COMPLAINT_PLAN,
    care_agents,
    start,
)


@dataclass(frozen=True)
class Waiting:
    scene: Scene
    owner: dict[str, str]
    other: dict[str, str]
    owner_id: UUID
    approval: str
    content_hash: str


def waiting_reply(env: Env, database: Database) -> Waiting:
    scene = new_scene(database)
    first, second = care_agents(database, scene)
    with fake_smtp() as server:
        gateway = ScriptedGateway(replies(COMPLAINT, COMPLAINT_PLAN, COMPLAINT_GOOD), "m")
        run_jobs(database, start(database, scene, gateway, int(server.server_address[1])), 8)
    pages = [env.client.get(f"{scene.base}/complaints", headers=each).json() for each in (first, second)]
    owner, other = (first, second) if pages[0]["total"] == 1 else (second, first)
    run = (pages[0] if owner is first else pages[1])["data"][0]["id"]
    detail = env.client.get(f"{scene.base}/complaints/{run}", headers=owner).json()
    sent = env.client.post(
        f"{scene.base}/complaints/{run}/send-for-approval",
        headers={**owner, "Idempotency-Key": str(uuid4())},
        json={"content_hash": detail["draft"]["content_hash"]},
    )
    assert sent.status_code == 201, sent.text
    approval = row(
        database,
        "SELECT id FROM workflow.approval WHERE subject_type = 'complaint_reply' AND workspace_id = %s",
        (scene.workspace,),
    )
    owned = row(
        database,
        "SELECT assignee_id FROM agent.agent_run WHERE id = %s",
        (UUID(run),),
    )
    return Waiting(
        scene, owner, other, UUID(str(owned[0])), str(approval[0]), detail["draft"]["content_hash"]
    )


def name_approver(database: Database, scene: Scene, user: UUID) -> None:
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO workflow.approver_assignment (id, workspace_id, subject_type, user_id, position) "
            "VALUES (%s, %s, 'complaint_reply', %s, 1)",
            (uuid4(), scene.workspace, user),
        )


def decide_as(env: Env, wait: Waiting, headers: dict[str, str]) -> httpx2.Response:
    body = {"decision": "approved", "content_hash": wait.content_hash}
    return env.client.post(
        f"{wait.scene.base}/approvals/{wait.approval}/decision",
        json=body,
        headers={**headers, "Idempotency-Key": str(uuid4())},
    )


# Helpers for the complaint-reply approval tests over HTTP: a waiting reply and who may decide it.

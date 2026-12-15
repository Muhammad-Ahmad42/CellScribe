import asyncio
import json
from dataclasses import dataclass
from uuid import UUID, uuid4

import httpx2
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.settings import MailSettings
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.modules.agent.mailer import MAIL_SETTINGS_SERVICE
from cellscribe.modules.agent.ports import AGENT_SERVICE
from cellscribe.modules.agent.ports_real import build_ports
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE
from cellscribe.tests.fake_smtp import Server
from cellscribe.tests.integration.agent_tools import (
    ENQUEUE,
    ScriptedRuntime,
    add_message,
    drain_others,
    registry,
    replies,
    set_autonomy,
)
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace, work_once
from cellscribe.tests.integration.quarantine_tools import headers_for

CLASSIFIED = '{"email_type": "analysis_request", "confidence_pct": 95}'
PLAN = '{"steps": [{"tool": "rank_worst_cells", "day": "2026-11-17", "limit": 3}]}'
GOOD = (
    '{"segments": [{"kind": "text", "text": "The worst cell is LON-0042 with a drop rate of "},'
    '{"kind": "figure", "fact_key": "worst.1.drop_rate.value"}, {"kind": "text", "text": "."}]}'
)


@dataclass(frozen=True)
class Scene:
    workspace: UUID
    message: UUID
    thread: UUID
    manager: dict[str, str]
    admin: dict[str, str]

    @property
    def base(self) -> str:
        return f"/v1/workspaces/{self.workspace}"


def new_scene(database: Database) -> Scene:
    workspace = new_workspace(database)
    with database.admin() as admin:
        drain_others(admin, workspace)
        message, thread = add_message(admin, workspace)
        set_autonomy(admin, workspace, "advise", ["operator.example"])
    manager = headers_for(database, workspace, "manager")
    return Scene(workspace, message, thread, manager, headers_for(database, workspace, "workspace_admin"))


def mail_settings(server: Server) -> MailSettings:
    return MailSettings(
        host="127.0.0.1",
        port=int(server.server_address[1]),
        security="none",
        sender="agent@cellscribe.example",
        web_address="http://web.example",
    )


def run_jobs(database: Database, services: dict[str, object], limit: int = 6) -> int:
    ran = 0
    while ran < limit and asyncio.run(work_once(database, registry(), "workspace", services)):
        ran += 1
    return ran


def draft_reply(database: Database, scene: Scene, server: Server) -> dict[str, object]:
    gateway = ScriptedGateway(replies(CLASSIFIED, PLAN, GOOD), "m")
    payload = json.dumps({"message_id": str(scene.message)})
    scalar(database, ENQUEUE, {"p": payload, "d": f"agent:{scene.message}"}, As(workspace=scene.workspace))
    services: dict[str, object] = {
        AGENT_SERVICE: build_ports(),
        MODEL_SERVICE: ScriptedRuntime(gateway),
        MAIL_SETTINGS_SERVICE: mail_settings(server),
    }
    run_jobs(database, services, 1)
    return services


def decide(client: TestClient, scene: Scene, approval: str, body: dict[str, str]) -> httpx2.Response:
    headers = {**scene.manager, "Idempotency-Key": str(uuid4())}
    return client.post(f"{scene.base}/approvals/{approval}/decision", json=body, headers=headers)


def row(database: Database, query: str, args: tuple[object, ...]) -> tuple[object, ...]:
    with database.admin() as admin:
        found = admin.execute(query, args).fetchone()
    assert found is not None
    return tuple(found)


# Helpers for the reply tests: a scene with a manager and an admin, one drafted reply and the job passes.

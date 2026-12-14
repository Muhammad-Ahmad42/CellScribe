import asyncio
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Any
from uuid import UUID, uuid4

import httpx2
from fastapi.testclient import TestClient

from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.modules.ai.jobs import KINDS as AI_KINDS
from cellscribe.modules.workflow.jobs import KINDS as WORKFLOW_KINDS
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import Scene, one
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.sources_tools import KEY, headers_for
from cellscribe.tests.integration.test_ai_notes import run_notes


@dataclass(frozen=True)
class Who:
    name: str = "manager"
    key: str | None = None


@dataclass(frozen=True)
class Desk:
    scene: Scene
    manager: dict[str, str]
    engineer: dict[str, str]
    care: dict[str, str]
    manager_id: UUID

    @property
    def base(self) -> str:
        return f"/v1/workspaces/{self.scene.workspace}"


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in (*WORKFLOW_KINDS, *AI_KINDS):
        if kind.scope == "workspace":
            found.register(kind)
    return found


async def _pass(database: Database, limit: int) -> int:
    ran = 0
    while ran < limit and await work_once(database, registry()):
        ran += 1
    return ran


def pass_jobs(database: Database, limit: int = 40) -> int:
    return asyncio.run(_pass(database, limit))


def new_desk(database: Database) -> Desk:
    scene, _ = run_notes(database, "good")
    pass_jobs(database)
    manager, manager_id = headers_for(database, scene.workspace, "manager")
    engineer, _ = headers_for(database, scene.workspace, "engineer")
    care, _ = headers_for(database, scene.workspace, "care_agent")
    return Desk(scene, manager, engineer, care, manager_id)


def new_client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def listing(client: TestClient, desk: Desk, who: str = "manager", view: str = "waiting_for_you") -> Any:
    answer = client.get(f"{desk.base}/approvals", params={"view": view}, headers=getattr(desk, who))
    assert answer.status_code == 200, answer.text
    return answer.json()


def decide(
    client: TestClient, desk: Desk, approval: str, body: dict[str, Any], who: Who | None = None
) -> httpx2.Response:
    asked = who or Who()
    headers = {**getattr(desk, asked.name), "Idempotency-Key": asked.key or str(uuid4())}
    return client.post(f"{desk.base}/approvals/{approval}/decision", json=body, headers=headers)


def approval_row(database: Database, approval: str) -> tuple[Any, ...]:
    return one(
        database,
        "SELECT status, decision, reason_code, comment, decided_by FROM workflow.approval WHERE id = %s",
        (approval,),
    )[0]


def note_state(database: Database, approval: str) -> str:
    rows = one(
        database,
        "SELECT n.state FROM ai.note n JOIN workflow.approval a ON a.subject_id = n.id WHERE a.id = %s",
        (approval,),
    )
    return str(rows[0][0])


# Helpers for the approval tests: a workspace with real notes and their approvals, three people and a client.

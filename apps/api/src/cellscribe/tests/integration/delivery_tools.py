import asyncio
import json
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import timedelta
from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.analysis.jobs import KINDS as ANALYSIS_KINDS
from cellscribe.modules.delivery.jobs import KINDS as DELIVERY_KINDS
from cellscribe.modules.delivery.sending.mail_source import MAIL_SERVICE, WEB_SERVICE
from cellscribe.tests.integration.analysis_tools import Scene, build_scene, enqueue_handover, today
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.sources_tools import headers_for

DAY = today() - timedelta(days=2)
DOMAIN = "example.com"
NOTIFY = "SELECT core.enqueue_job('notify', CAST(:p AS jsonb), :d, NULL)"


@dataclass(frozen=True)
class Setup:
    scene: Scene
    admin: dict[str, str]
    admin_id: UUID
    address: str
    list_id: UUID

    @property
    def base(self) -> str:
        return f"/v1/workspaces/{self.scene.workspace}"


def prepare(database: Database, with_list: bool = True) -> Setup:
    scene = build_scene(database, [DAY], {DAY: [0, 1, 2]})
    admin, admin_id = headers_for(database, scene.workspace, "workspace_admin")
    list_id = uuid7()
    with database.admin() as conn:
        conn.execute(
            "UPDATE core.job SET run_after = now() + interval '1 hour' "
            "WHERE workspace_id IS DISTINCT FROM %s AND done_at IS NULL AND failed_at IS NULL",
            (scene.workspace,),
        )
        row = conn.execute("SELECT email FROM core.app_user WHERE id = %s", (admin_id,)).fetchone()
        assert row is not None
        address = str(row[0]).lower()
        conn.execute(
            "INSERT INTO agent.setting (workspace_id, inside_domains) VALUES (%s, %s)",
            (scene.workspace, [DOMAIN]),
        )
        if with_list:
            conn.execute(
                "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status) "
                "VALUES (%s, %s, 'Team', 'internal', 'approved')",
                (list_id, scene.workspace),
            )
            conn.execute(
                "INSERT INTO delivery.recipient_list_member (list_id, workspace_id, address) "
                "VALUES (%s, %s, %s)",
                (list_id, scene.workspace, address),
            )
            conn.execute(
                "INSERT INTO agent.release_rule (workspace_id, email_type, rule, recipient_list_id) "
                "VALUES (%s, 'kpi_report', 'send', %s)",
                (scene.workspace, list_id),
            )
    return Setup(scene, admin, admin_id, address, list_id)


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in (*ANALYSIS_KINDS, *DELIVERY_KINDS):
        found.register(kind)
    return found


def services(root: Path, sender: object) -> Mapping[str, object]:
    return {
        STORAGE_SERVICE: LocalStorage(root),
        MAIL_SERVICE: sender,
        WEB_SERVICE: "https://app.example.test",
    }


async def _drain(database: Database, given: Mapping[str, object], limit: int) -> int:
    ran = 0
    found = registry()
    while ran < limit and await work_once(database, found, services=given):
        ran += 1
    return ran


def drain(database: Database, given: Mapping[str, object], limit: int = 40) -> int:
    return asyncio.run(_drain(database, given, limit))


def finish_run(database: Database, setup: Setup) -> UUID:
    with database.admin() as conn:
        row = conn.execute(
            "UPDATE analysis.run SET state = 'done', finished_at = now() WHERE workspace_id = %s "
            "RETURNING id",
            (setup.scene.workspace,),
        ).fetchone()
    assert row is not None
    run = UUID(str(row[0]))
    body = json.dumps({"run_id": str(run)})
    scalar(database, NOTIFY, {"p": body, "d": f"notify:run:{run}"}, As(workspace=setup.scene.workspace))
    return run


def analyse(database: Database, setup: Setup, given: Mapping[str, object]) -> int:
    enqueue_handover(database, setup.scene, DAY)
    drain(database, given)
    finish_run(database, setup)
    return drain(database, given)


def with_storage(client: TestClient, root: Path) -> None:
    client.app.state.storage = StorageRuntime(LocalStorage(root), LinkSigner(b"k" * 32))  # type: ignore[attr-defined]


# Helpers for delivery's integration tests: an analysed day, a list and a member, and a drain of jobs.

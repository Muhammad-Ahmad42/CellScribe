import asyncio
from dataclasses import dataclass
from email.message import EmailMessage
from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.integrations.scanner.clamd import ClamdScanner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.job_kinds import job_registry
from cellscribe.modules.intake.gate.settings import GATE_SERVICE, GateSettings
from cellscribe.modules.intake.jobs import SCANNER_SERVICE, STORAGE_SERVICE
from cellscribe.tests.fake_clamd import Mode, running_clamd
from cellscribe.tests.integration.gate_tools import allow
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import (
    Edge,
    Signing,
    fresh,
    mailbox_in_new_workspace,
    post,
    rows,
)
from cellscribe.tests.integration.job_tools import work_once
from cellscribe.tests.integration.quarantine_tools import headers_for

BIDI = chr(0x202E)
SENDER = "billing@sender.example"
PASSING = "mx.example; dmarc=pass header.from=sender.example"


@dataclass(frozen=True)
class Flow:
    workspace: UUID
    mailbox: UUID
    address: str
    key_id: str
    admin: dict[str, str]


def start(client: TestClient, edge: Edge, database: Database, allowed: bool = False) -> Flow:
    workspace, mailbox, address = mailbox_in_new_workspace(database)
    if allowed:
        with database.admin() as admin:
            allow(admin, workspace, SENDER)
    return Flow(
        workspace, mailbox, address, fresh(client, edge), headers_for(database, workspace, "workspace_admin")
    )


def mail_with(
    files: list[tuple[str, bytes]], subject: str = "Week 46 KPIs", body: str = "Drop rate is up."
) -> bytes:
    found = EmailMessage()
    found["From"] = SENDER
    found["To"] = "kpi@mail.example"
    found["Subject"] = subject
    found["Message-ID"] = f"<{uuid7()}@sender.example>"
    found.set_content(body)
    for name, data in files:
        found.add_attachment(data, maintype="application", subtype="octet-stream", filename=name)
    return found.as_bytes()


def send(client: TestClient, database: Database, flow: Flow, raw: bytes) -> UUID:
    assert post(client, flow.address, raw, Signing(key_id=flow.key_id, auth=PASSING)).status_code == 202
    found = rows(database, flow.mailbox)
    assert len(found) == 1
    ident = found[0][0]
    assert isinstance(ident, UUID)
    return ident


async def _pass(database: Database, root: Path, mode: Mode) -> bool:
    async with running_clamd(mode) as fake:
        services = {
            STORAGE_SERVICE: LocalStorage(root),
            SCANNER_SERVICE: ClamdScanner("127.0.0.1", fake.port, 5),
            GATE_SERVICE: GateSettings(),
        }
        return await work_once(database, job_registry(), "workspace", services)


def run_worker(database: Database, root: Path, workspace: UUID, mode: Mode = "scan") -> bool:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET run_after = now() + interval '1 hour' "
            "WHERE workspace_id <> %s AND done_at IS NULL AND failed_at IS NULL",
            (workspace,),
        )
    return asyncio.run(_pass(database, root, mode))


def queue(client: TestClient, flow: Flow) -> list[dict[str, object]]:
    answer = client.get(f"/v1/workspaces/{flow.workspace}/jobs", headers=flow.admin)
    assert answer.status_code == 200
    return list(answer.json()["data"])


def quarantine(flow: Flow) -> str:
    return f"/v1/workspaces/{flow.workspace}/quarantine"


def headers_workspace(database: Database) -> tuple[UUID, dict[str, str]]:
    workspace, _, _ = mailbox_in_new_workspace(database)
    return workspace, headers_for(database, workspace, "engineer")


# Helpers for the intake flow tests: a flow, a signed message, one worker pass and the queue.

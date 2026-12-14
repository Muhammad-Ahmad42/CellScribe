import asyncio
import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass, field
from email.message import EmailMessage
from pathlib import Path
from typing import cast
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.registry import JobKind, JobRegistry
from cellscribe.integrations.scanner.clamd import ClamdScanner
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.modules.intake.gate.jobs import STEPS, gate, gate_subjects
from cellscribe.modules.intake.gate.settings import GATE_SERVICE, GateSettings
from cellscribe.modules.intake.jobs import SCANNER_SERVICE, STORAGE_SERVICE
from cellscribe.tests.fake_clamd import Mode, running_clamd
from cellscribe.tests.integration.calls import As, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import kind_name, new_workspace, work_once

GOOD_AUTH = "mx.cellscribe.example; dmarc=pass header.from=operator.example"
ENQUEUE = "SELECT core.enqueue_job(:k, CAST(:p AS jsonb), :d, NULL)"


@dataclass(frozen=True)
class Sent:
    from_addr: str = "ops@operator.example"
    auth: str = GOOD_AUTH
    headers: Mapping[str, str] = field(default_factory=dict)
    age: str = "0 seconds"
    message_id: str | None = None


@dataclass(frozen=True)
class Stored:
    workspace: UUID
    message_id: UUID
    mailbox_id: UUID
    key: StorageKey


def new_mailbox(admin: Admin, workspace: UUID) -> UUID:
    found = uuid7()
    admin.execute(
        "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s)",
        (found, workspace, f"in-{found}@cellscribe.example"),
    )
    return found


def allow(admin: Admin, workspace: UUID, pattern: str, kind: str = "address") -> None:
    admin.execute(
        "INSERT INTO intake.sender_allowlist (id, workspace_id, pattern, kind) VALUES (%s, %s, %s, %s)",
        (uuid7(), workspace, pattern, kind),
    )


def mail(sender: str = "Ops <ops@operator.example>", subject: str = "Week 46 KPIs") -> EmailMessage:
    found = EmailMessage()
    found["From"] = sender
    found["To"] = "noc@cellscribe.example"
    found["Subject"] = subject
    found["Message-ID"] = f"<{uuid7()}@operator.example>"
    found.set_content("Drop rate is up on LON-0042. Call +44 7700 900123.")
    return found


def add_message(admin: Admin, root: Path, ids: tuple[UUID, UUID], raw: bytes, sent: Sent = Sent()) -> Stored:
    workspace, mailbox = ids
    message_id, thread_id = uuid7(), uuid7()
    internet_id = sent.message_id or f"<{message_id}@operator.example>"
    key = workspace_key(workspace, "mail", str(mailbox), hashlib.sha256(internet_id.encode()).hexdigest())
    path = LocalStorage(root).path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)
    admin.execute(
        "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) VALUES (%s, %s, %s, %s)",
        (thread_id, workspace, mailbox, internet_id.lower()),
    )
    auth = json.dumps({"results": sent.auth, "envelope_from": sent.from_addr, "key_id": "k1"})
    ids_row = (message_id, workspace, thread_id, mailbox, internet_id)
    admin.execute(
        "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
        "from_addr, received_at, auth, headers, raw_key, envelope_to) VALUES (%s, %s, %s, %s, %s, %s, "
        "now() - %s::interval, CAST(%s AS jsonb), CAST(%s AS jsonb), %s, 'noc@cellscribe.example')",
        (*ids_row, sent.from_addr, sent.age, auth, json.dumps(dict(sent.headers)), key.value),
    )
    return Stored(workspace, message_id, mailbox, key)


def enqueue_gate(database: Database, workspace: UUID, kind: str, message_id: UUID, dedupe: str = "") -> int:
    params = {
        "k": kind,
        "p": json.dumps({"message_id": str(message_id)}),
        "d": dedupe or f"{kind}:{message_id}",
    }
    found = scalar(database, ENQUEUE, params, As(workspace=workspace))
    assert isinstance(found, int)
    return found


def gate_registry(kind: str) -> JobRegistry:
    registry = JobRegistry()
    registry.register(JobKind(kind, "workspace", gate, "Check an email", steps=STEPS, subjects=gate_subjects))
    return registry


async def gate_once(
    database: Database, root: Path, port: int, kind: str, limits: GateSettings | None = None
) -> bool:
    services = {
        STORAGE_SERVICE: LocalStorage(root),
        SCANNER_SERVICE: ClamdScanner("127.0.0.1", port, 5),
        GATE_SERVICE: limits or GateSettings(),
    }
    return await work_once(database, gate_registry(kind), "workspace", services)


def outcome(admin: Admin, message_id: UUID) -> tuple[object, ...]:
    row = admin.execute(
        "SELECT gate, subject, from_name, body_masked, gated_at IS NOT NULL FROM intake.mail_message "
        "WHERE id = %s",
        (message_id,),
    ).fetchone()
    assert row is not None
    return tuple(row)


def holds(admin: Admin, message_id: UUID) -> list[list[str]]:
    rows = admin.execute(
        "SELECT reason_codes FROM intake.hold WHERE message_id = %s AND stage = 'gate'", (message_id,)
    ).fetchall()
    return [list(cast(list[str], row[0])) for row in rows]


def attachments(admin: Admin, message_id: UUID) -> list[tuple[object, ...]]:
    rows = admin.execute(
        "SELECT name, media_type, size_bytes, scan, verdict, threat_name, object_key IS NOT NULL "
        "FROM intake.attachment WHERE message_id = %s ORDER BY name",
        (message_id,),
    ).fetchall()
    return [tuple(row) for row in rows]


def jobs_named(admin: Admin, workspace: UUID, kind: str) -> list[dict[str, object]]:
    rows = admin.execute(
        "SELECT payload FROM core.job WHERE workspace_id = %s AND kind = %s ORDER BY id", (workspace, kind)
    ).fetchall()
    return [dict(cast(dict[str, object], row[0])) for row in rows]


def events_of(admin: Admin, workspace: UUID, message_id: UUID) -> int:
    row = admin.execute(
        "SELECT count(*) FROM core.event_outbox WHERE workspace_id = %s AND type = 'quarantine.changed' "
        "AND resource_type = 'email' AND resource_id = %s",
        (workspace, str(message_id)),
    ).fetchone()
    return int(str(row[0])) if row else 0


def audit_detail(admin: Admin, workspace: UUID, message_id: UUID) -> list[tuple[str, dict[str, object]]]:
    rows = admin.execute(
        "SELECT action, detail FROM audit.event WHERE workspace_id = %s AND target = %s ORDER BY seq",
        (workspace, f"intake.mail_message:{message_id}"),
    ).fetchall()
    return [(str(row[0]), dict(cast(dict[str, object], row[1]))) for row in rows]


@dataclass(frozen=True)
class Case:
    database: Database
    root: Path
    workspace: UUID
    mailbox: UUID
    kind: str


def new_case(
    database: Database,
    root: Path,
    allowed: tuple[tuple[str, str], ...] = (("ops@operator.example", "address"),),
) -> Case:
    workspace = new_workspace(database)
    with database.admin() as admin:
        mailbox = new_mailbox(admin, workspace)
        for pattern, kind in allowed:
            allow(admin, workspace, pattern, kind)
    return Case(database, root, workspace, mailbox, kind_name())


async def _pass(case: Case, mode: Mode, limits: GateSettings | None) -> bool:
    async with running_clamd(mode) as fake:
        return await gate_once(case.database, case.root, fake.port, case.kind, limits)


def put(case: Case, raw: bytes, sent: Sent = Sent()) -> Stored:
    with case.database.admin() as admin:
        stored = add_message(admin, case.root, (case.workspace, case.mailbox), raw, sent)
    enqueue_gate(case.database, case.workspace, case.kind, stored.message_id)
    return stored


def run_once(case: Case, mode: Mode = "scan", limits: GateSettings | None = None) -> bool:
    return asyncio.run(_pass(case, mode, limits))


def deliver(
    case: Case, raw: bytes, sent: Sent = Sent(), mode: Mode = "scan", limits: GateSettings | None = None
) -> Stored:
    stored = put(case, raw, sent)
    assert run_once(case, mode, limits)
    return stored


# Gate test helpers: mailbox, allowlist, an email stored per the hook's rows, one gate pass, and the results.

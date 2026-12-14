import hashlib
import json
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path
from uuid import UUID, uuid4

from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key()
PASSING = (
    "mx.example; spf=pass smtp.mailfrom=sender.example; dkim=pass; dmarc=pass header.from=sender.example"
)
FAILING = "mx.example; spf=softfail; dkim=none; dmarc=fail"
MAILBOX = (
    "INSERT INTO intake.mailbox (id, workspace_id, address) VALUES (%s, %s, %s) "
    "ON CONFLICT (lower(address)) DO NOTHING"
)
THREAD = "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) VALUES (%s, %s, %s, %s)"
MESSAGE = (
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, auth, headers, raw_key, gate, gated_at, subject, from_name, envelope_to, "
    "body_masked) VALUES (%s, %s, %s, %s, %s, %s, now() - %s::interval, %s::jsonb, '{}', %s, %s, now(), "
    "%s, %s, %s, %s)"
)
ATTACHMENT = (
    "INSERT INTO intake.attachment (id, workspace_id, message_id, name, media_type, size_bytes, sha256, "
    "scan, object_key, verdict, threat_name) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)"
)
HOLD = (
    "INSERT INTO intake.hold (id, workspace_id, message_id, stage, reason_codes, held_at) "
    "VALUES (%s, %s, %s, %s, %s, now() - %s::interval)"
)


@dataclass(frozen=True)
class FileSpec:
    name: str = "statement.csv"
    media_type: str = "text/csv"
    verdict: str = "allowed"
    scan: str = "clean"
    threat: str | None = None


@dataclass(frozen=True)
class Spec:
    from_addr: str = "billing@sender.example"
    from_name: str | None = None
    subject: str | None = "Account statement"
    body: str | None = "Dear customer, call [phone number]."
    auth: str = PASSING
    reasons: tuple[str, ...] = ("sender_not_allowed",)
    stage: str = "gate"
    files: tuple[FileSpec, ...] = ()
    age: str = "0 seconds"


@dataclass
class Held:
    workspace: UUID
    message_id: UUID
    hold_id: UUID
    raw: StorageKey
    stored: list[StorageKey] = field(default_factory=list)


def put_object(root: Path, key: StorageKey, data: bytes) -> None:
    path = LocalStorage(root).path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def hold_message(admin: Admin, root: Path, workspace: UUID, spec: Spec = Spec()) -> Held:
    mailbox, thread, message = uuid7(), uuid7(), uuid7()
    address = f"{mailbox}@mail.example"
    admin.execute(MAILBOX, (mailbox, workspace, address))
    admin.execute(THREAD, (thread, workspace, mailbox, f"<{message}@x>"))
    raw = workspace_key(workspace, "mail", str(mailbox), hashlib.sha256(message.bytes).hexdigest())
    put_object(root, raw, b"raw message")
    auth = json.dumps({"results": spec.auth, "envelope_from": "", "key_id": "k1"})
    values = (message, workspace, thread, mailbox, f"<{message}@x>", spec.from_addr, spec.age, auth)
    admin.execute(
        MESSAGE,
        (*values, raw.value, "quarantine", spec.subject, spec.from_name, address, spec.body),
    )
    held = Held(workspace, message, uuid7(), raw)
    for item in spec.files:
        key = workspace_key(workspace, "mail", str(mailbox), str(uuid4()))
        put_object(root, key, b"attachment")
        held.stored.append(key)
        digest = hashlib.sha256(item.name.encode()).digest()
        row = (uuid7(), workspace, message, item.name, item.media_type, 10, digest, item.scan)
        admin.execute(ATTACHMENT, (*row, key.value, item.verdict, item.threat))
    admin.execute(HOLD, (held.hold_id, workspace, message, spec.stage, list(spec.reasons), spec.age))
    return held


@dataclass(frozen=True)
class Env:
    client: TestClient
    root: Path


def make_env(database: Database, root: Path) -> Iterator[Env]:
    app = access_app(database, KEY)
    app.state.storage = StorageRuntime(LocalStorage(root), LinkSigner(b"s" * 32))
    with TestClient(app, raise_server_exceptions=False) as found:
        yield Env(found, root)


def headers_for(database: Database, workspace: UUID, role: str) -> dict[str, str]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, role)
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def with_key(headers: dict[str, str]) -> dict[str, str]:
    return {**headers, "Idempotency-Key": str(uuid4())}


def base(workspace: UUID) -> str:
    return f"/v1/workspaces/{workspace}"


@dataclass(frozen=True)
class Setup:
    workspace: UUID
    admin: dict[str, str]
    engineer: dict[str, str]


def setup(database: Database) -> Setup:
    workspace = new_workspace(database)
    return Setup(
        workspace,
        headers_for(database, workspace, "workspace_admin"),
        headers_for(database, workspace, "engineer"),
    )


def held(env: Env, database: Database, spec: Spec | None = None) -> tuple[Setup, Held]:
    who = setup(database)
    with database.admin() as admin:
        return who, hold_message(admin, env.root, who.workspace, spec or Spec())


def scalar(database: Database, query: str, *values: object) -> object:
    with database.admin() as admin:
        row = admin.execute(query, values).fetchone()
    return row[0] if row else None


def count(database: Database, query: str, *values: object) -> int:
    return int(str(scalar(database, query, *values)))


def exists(env: Env, key: str) -> bool:
    return (env.root / key).exists()


# Quarantine and rules test helpers: held messages made as the hook and the gate write them, a client, people.

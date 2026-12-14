import hashlib
import hmac
from dataclasses import dataclass, field
from pathlib import Path
from typing import cast
from urllib.parse import quote
from uuid import UUID

from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.config import Settings
from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.links import LinkSigner
from cellscribe.integrations.storage.local import LocalStorage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.main import create_app
from cellscribe.modules.intake.hook.settings import HookRuntime, HookSettings
from cellscribe.tests.integration.access_app import loader_for
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.tokens import SigningKey

HOOK_KEY = "hook-secret-for-tests-0123456789-abcdef"
OLD_KEY = "older-hook-secret-0123456789-abcdefgh"
KEY_ID = "edge-test"
NOW = 1794971520.0
LIMIT = 1000
MAILBOX = "INSERT INTO intake.mailbox (id, workspace_id, address, state) VALUES (%s, %s, %s, %s)"
LINK_KEY = b"l" * 32


def hook_settings(**changed: object) -> HookSettings:
    values: dict[str, object] = {
        "key_id": KEY_ID,
        "secret": HOOK_KEY,
        "previous_key_id": "",
        "previous_secret": "",
        "workspace_limit": LIMIT,
        "recipient_limit": LIMIT,
        "window_seconds": 3600,
    }
    values.update(changed)
    if "key_limit" in values:
        values["workspace_limit"] = values.pop("key_limit")
    return HookSettings.model_validate(values)


@dataclass
class Clock:
    now: float = NOW

    def __call__(self) -> float:
        return self.now


@dataclass
class Edge:
    clock: Clock = field(default_factory=Clock)


def hook_app(database: Database, key: SigningKey, root: Path, edge: Edge) -> FastAPI:
    storage = StorageRuntime(LocalStorage(root), LinkSigner(LINK_KEY))
    return create_app(
        Settings(environment="test", trusted_forwarders=()),
        loader_for(database, key),
        lambda: storage,
        lambda: HookRuntime(hook_settings(), edge.clock),
    )


def encode(value: str) -> str:
    return quote(value, safe="!\"#$&'()*+,-./:;<=>?@[\\]^_`{|}~")


def sign(signing_key: str, fields: dict[str, str], body: bytes) -> str:
    names = ("timestamp", "key_id", "envelope_from", "envelope_to", "auth_results")
    text = "\n".join(["v1", *(fields[name] for name in names), hashlib.sha256(body).hexdigest()])
    return "v1=" + hmac.new(signing_key.encode(), text.encode(), hashlib.sha256).hexdigest()


@dataclass(frozen=True)
class Signing:
    key: str = HOOK_KEY
    key_id: str = KEY_ID
    stamp: float = NOW
    auth: str = "mx.example; dmarc=pass"


def signed_headers(recipient: str, body: bytes, how: Signing = Signing()) -> dict[str, str]:
    fields = {
        "timestamp": str(int(how.stamp)),
        "key_id": how.key_id,
        "envelope_from": "",
        "envelope_to": encode(recipient),
        "auth_results": encode(how.auth),
    }
    return {
        "CellScribe-Timestamp": fields["timestamp"],
        "CellScribe-Key-Id": how.key_id,
        "CellScribe-Envelope-From": fields["envelope_from"],
        "CellScribe-Envelope-To": fields["envelope_to"],
        "CellScribe-Auth-Results": fields["auth_results"],
        "CellScribe-Signature": sign(how.key, fields, body),
        "Content-Type": "message/rfc822",
    }


def use(client: TestClient, edge: Edge, settings: HookSettings) -> None:
    cast(FastAPI, client.app).state.hook = HookRuntime(settings, edge.clock)


def fresh(client: TestClient, edge: Edge, **changed: object) -> str:
    key_id = f"edge-{uuid7().hex[:12]}"
    use(client, edge, hook_settings(key_id=key_id, **changed))
    return key_id


def message(ident: str | None, sender: str = "billing@sender.example") -> bytes:
    lines = [f"From: {sender}", "To: kpi@mail.example", "Subject: Report"]
    if ident is not None:
        lines.append(f"Message-ID: <{ident}@sender.example>")
    return ("\r\n".join(lines) + "\r\n\r\nBody text\r\n").encode()


def post(client: TestClient, recipient: str, body: bytes, how: Signing = Signing()) -> Response:
    headers = signed_headers(recipient, body, how)
    return client.post("/v1/hooks/mail-routing", content=body, headers=headers)


def add_mailbox(admin: Admin, workspace: UUID, state: str = "connected") -> tuple[UUID, str]:
    found, address = uuid7(), f"in-{uuid7()}@mail.example"
    admin.execute(MAILBOX, (found, workspace, address, state))
    return found, address


def problem_shape(response: Response) -> tuple[int, dict[str, str], dict[str, object]]:
    body = dict(response.json())
    body.pop("trace_id", None)
    keep = {"content-type", "cache-control", "x-content-type-options"}
    return response.status_code, {k: v for k, v in response.headers.items() if k in keep}, body


MESSAGES = (
    "SELECT id, from_addr, envelope_to, auth, headers, raw_key, workspace_id, internet_message_id "
    "FROM intake.mail_message WHERE mailbox_id = %s"
)


def rows(database: Database, mailbox: UUID) -> list[tuple[object, ...]]:
    with database.admin() as admin:
        return [tuple(row) for row in admin.execute(MESSAGES, (mailbox,)).fetchall()]


def jobs(database: Database, message_id: object) -> list[tuple[object, ...]]:
    with database.admin() as admin:
        found = admin.execute(
            "SELECT kind, payload, workspace_id, dedupe_key FROM core.job "
            "WHERE kind = 'gate' AND payload ->> 'message_id' = %s",
            (str(message_id),),
        )
        return [tuple(row) for row in found.fetchall()]


def mailbox_in_new_workspace(database: Database, state: str = "connected") -> tuple[UUID, UUID, str]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        mailbox, address = add_mailbox(admin, workspace, state)
    return workspace, mailbox, address


# Test tools for the mail-routing hook: the app, the signing, sample messages and mailbox rows.

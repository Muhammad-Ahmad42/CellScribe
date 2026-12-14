import hashlib
import secrets
from collections.abc import Iterator
from dataclasses import dataclass
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.tokens import claims, mint, rsa_key

KEY = rsa_key("admin-1")


@dataclass(frozen=True)
class Actor:
    id: UUID
    subject: str
    email: str

    def headers(self, **changes: object) -> dict[str, str]:
        token = mint(KEY, claims(sub=self.subject, email=self.email, **changes))
        return {"Authorization": f"Bearer {token}"}


@dataclass(frozen=True)
class Org:
    id: UUID
    first: UUID
    second: UUID
    boss: Actor
    lead: Actor
    engineer: Actor


def actor(database: Database) -> Actor:
    with database.admin() as admin:
        user, subject, email = person(admin)
    return Actor(user, subject, email)


def organisation(database: Database) -> Org:
    boss, lead, engineer = actor(database), actor(database), actor(database)
    with database.admin() as admin:
        org = seed.organisation(admin)
        first, second = seed.workspace(admin, org), seed.workspace(admin, org)
        seed.org_admin(admin, org, boss.id)
        seed.member(admin, first, lead.id, "workspace_admin")
        seed.member(admin, first, engineer.id, "engineer")
        seed.member(admin, second, lead.id, "workspace_admin")
    return Org(org, first, second, boss, lead, engineer)


def keyed(who: Actor, **changes: object) -> dict[str, str]:
    return {**who.headers(**changes), "Idempotency-Key": secrets.token_hex(8)}


def set_token(database: Database, invitation: object) -> str:
    token = secrets.token_hex(32)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.invitation SET token_hash = %s WHERE id = %s",
            (hashlib.sha256(token.encode()).digest(), invitation),
        )
    return token


def admin_client(database: Database, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("CELLSCRIBE_MAILBOX_DOMAIN", "mail.example.test")
    monkeypatch.setenv("CELLSCRIBE_DATA_REGION", "eu")
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


# Helpers for the admin API tests: actors with tokens, an organisation with two workspaces, a client.
